from __future__ import annotations

import asyncio
import json
import logging
import shutil
import time
import uuid
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, JSONResponse, Response
from redis.exceptions import RedisError
from rq import Queue, Retry
from rq.worker import Worker

from .limits import (
    check_lang,
    check_preset,
    check_upload,
    clear_running,
    client_ip,
    mark_running,
    rate_limit,
    sanitize_filename,
)
from .purge import job_dir, purge_job, sweep
from .settings import settings
from .store import KINDS, LIGHT_KINDS, get_job, public_job, put_job, redis_client

log = logging.getLogger("api")
logging.basicConfig(level=logging.INFO)

TIMEOUTS = {
    "ocr": 300,
    "tables": 300,
    "compress": 90,
    "docx": 120,
    "images": 90,
    "unlock": 60,
    "flatten": 90,
    "repair": 60,
    "pdfa": 90,
    "grayscale": 90,
    "extractimg": 90,
    "text": 60,
    "protect": 60,
    "office": 120,
    "pptx": 90,
}

DOWNLOAD_TYPES = {
    "ocr": "application/pdf",
    "compress": "application/pdf",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "tables": "application/zip",
    "images": "application/zip",
    "unlock": "application/pdf",
    "flatten": "application/pdf",
    "repair": "application/pdf",
    "pdfa": "application/pdf",
    "grayscale": "application/pdf",
    "extractimg": "application/zip",
    "text": "application/zip",
    "protect": "application/pdf",
    "office": "application/pdf",
    "pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
}


async def _purge_loop() -> None:
    while True:
        try:
            r = redis_client()
            sweep(r)
        except Exception as exc:  # noqa: BLE001
            log.warning("purge sweep failed: %s", exc)
        await asyncio.sleep(30)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Path(settings.job_dir).mkdir(parents=True, exist_ok=True)
    task = asyncio.create_task(_purge_loop())
    try:
        yield
    finally:
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass


app = FastAPI(title="Bindmark", version=settings.version, lifespan=lifespan)


def _web() -> Path:
    return Path(settings.web_dir)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["X-Frame-Options"] = "DENY"
    if request.url.path.startswith("/vendor/"):
        response.headers["Cache-Control"] = "public, max-age=604800, immutable"
    else:
        response.headers["Cache-Control"] = "no-store"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; img-src 'self' data: blob:; style-src 'self'; "
        "script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'"
    )
    return response


def _queue_stats(r) -> tuple[int, int]:
    try:
        queue = Queue(settings.queue_name, connection=r)
        depth = len(queue)
        workers = Worker.count(connection=r)
        return depth, int(workers)
    except Exception:  # noqa: BLE001
        return 0, 0


@app.get("/health")
def health() -> dict:
    redis_ok = False
    queue_depth = 0
    workers = 0
    try:
        r = redis_client()
        redis_ok = bool(r.ping())
        if redis_ok:
            queue_depth, workers = _queue_stats(r)
    except RedisError:
        redis_ok = False
    disk = shutil.disk_usage(settings.job_dir)
    disk_free_mb = disk.free // (1024 * 1024)
    disk_ok = disk_free_mb >= settings.min_disk_mb
    return {
        "ok": redis_ok and disk_ok,
        "redis": redis_ok,
        "queue": settings.queue_name,
        "queue_depth": queue_depth,
        "max_queue_depth": settings.max_queue_depth,
        "workers": workers,
        "disk_free_mb": disk_free_mb,
        "min_disk_mb": settings.min_disk_mb,
        "max_pages": settings.max_pages,
        "kinds": list(KINDS),
        "version": settings.version,
        "max_upload_bytes": settings.max_upload_bytes,
        "job_ttl_seconds": settings.job_ttl_seconds,
    }


@app.get("/")
def index() -> FileResponse:
    page = _web() / "index.html"
    if not page.is_file():
        raise HTTPException(500, {"error": "web UI missing"})
    return FileResponse(page, media_type="text/html; charset=utf-8")


@app.get("/styles.css")
def styles() -> FileResponse:
    return FileResponse(_web() / "styles.css", media_type="text/css")


@app.get("/app.js")
def script() -> FileResponse:
    return FileResponse(_web() / "app.js", media_type="text/javascript")


@app.get("/client-pdf.js")
def client_pdf() -> FileResponse:
    return FileResponse(_web() / "client-pdf.js", media_type="text/javascript")


@app.get("/vendor/{name}")
def vendor(name: str) -> FileResponse:
    allowed = {
        "pdf-lib.min.js": "text/javascript",
        "pdf.min.js": "text/javascript",
        "pdf.worker.min.js": "text/javascript",
    }
    media = allowed.get(name)
    if not media:
        raise HTTPException(404, {"error": "not found"})
    path = _web() / "vendor" / name
    if not path.is_file():
        raise HTTPException(404, {"error": "not found"})
    return FileResponse(path, media_type=media)


@app.get("/api/languages")
def languages() -> dict:
    return {
        "installed": ["eng", "osd", "fra", "deu", "spa", "por", "ita"],
        "default": "eng",
        "hint": "Combine with plus, for example eng+fra",
    }


def _check_capacity(r) -> None:
    disk = shutil.disk_usage(settings.job_dir)
    disk_free_mb = disk.free // (1024 * 1024)
    if disk_free_mb < settings.min_disk_mb:
        raise HTTPException(
            503,
            {
                "error": "the press is short on disk. Try again after tickets finish.",
                "disk_free_mb": disk_free_mb,
            },
        )
    depth, _workers = _queue_stats(r)
    if depth >= settings.max_queue_depth:
        raise HTTPException(
            503,
            {
                "error": "the job queue is full. Wait for a ticket to finish, then retry.",
                "queue_depth": depth,
                "max_queue_depth": settings.max_queue_depth,
            },
        )


def _job_options(
    kind: str,
    lang: str,
    preset: str,
    force_ocr: str,
    dpi: str,
    fmt: str,
    pdfa: str = "2",
    deny_print: str = "0",
    deny_modify: str = "1",
    deny_extract: str = "1",
) -> dict:
    options: dict = {}
    if kind == "ocr":
        options["lang"] = check_lang(lang)
        options["force_ocr"] = force_ocr in {"1", "true", "on", "yes"}
    if kind == "tables":
        options["lang"] = check_lang(lang)
    if kind == "compress":
        options["preset"] = check_preset(preset)
    if kind == "images":
        try:
            value = int(dpi or "110")
        except ValueError as exc:
            raise HTTPException(400, {"error": "dpi must be a number"}) from exc
        options["dpi"] = max(72, min(150, value))
        fmt_value = (fmt or "png").strip().lower()
        if fmt_value not in {"png", "jpeg", "jpg"}:
            raise HTTPException(400, {"error": "format must be png or jpeg"})
        options["format"] = "jpeg" if fmt_value == "jpg" else fmt_value
    if kind == "pdfa":
        level = (pdfa or "2").strip()
        if level not in {"1", "2", "3"}:
            raise HTTPException(400, {"error": "pdfa must be 1, 2, or 3"})
        options["pdfa"] = level
    if kind == "protect":
        options["deny_print"] = deny_print in {"1", "true", "on", "yes"}
        options["deny_modify"] = deny_modify in {"1", "true", "on", "yes"}
        options["deny_extract"] = deny_extract in {"1", "true", "on", "yes"}
    return options


@app.post("/api/jobs")
async def create_job(
    request: Request,
    kind: str = Form(...),
    file: UploadFile = File(...),
    lang: str = Form("eng"),
    preset: str = Form("balanced"),
    force_ocr: str = Form("0"),
    password: str = Form(""),
    dpi: str = Form("110"),
    fmt: str = Form("png"),
    pdfa: str = Form("2"),
    deny_print: str = Form("0"),
    deny_modify: str = Form("1"),
    deny_extract: str = Form("1"),
):
    kind = (kind or "").strip().lower()
    if kind not in KINDS:
        raise HTTPException(
            400,
            {
                "error": (
                    "kind must be ocr, tables, compress, docx, images, unlock, flatten, "
                    "repair, pdfa, grayscale, extractimg, text, or protect"
                )
            },
        )

    filename = sanitize_filename(file.filename or "upload.pdf")
    head = await file.read(16)
    rest = await file.read(settings.max_upload_bytes + 1)
    blob = head + rest
    sniffed = check_upload(kind, filename, len(blob), head)
    options = _job_options(
        kind,
        lang,
        preset,
        force_ocr,
        dpi,
        fmt,
        pdfa,
        deny_print,
        deny_modify,
        deny_extract,
    )
    if kind == "protect" and not (password or "").strip():
        raise HTTPException(400, {"error": "protect needs a password"})

    r = redis_client()
    ip = client_ip(request)
    rate_limit(r, ip)
    _check_capacity(r)

    job_id = uuid.uuid4().hex
    dest = job_dir(job_id)
    dest.mkdir(parents=True, exist_ok=True)
    suffix = Path(filename).suffix.lower() or (".pdf" if sniffed == "pdf" else ".bin")
    input_path = dest / f"input{suffix}"
    input_path.write_bytes(blob)
    if kind in {"unlock", "protect"} and (password or "").strip():
        secret = dest / ".password"
        secret.write_text(password.strip("\n"), encoding="utf-8")
        secret.chmod(0o600)

    now = time.time()
    record = {
        "id": job_id,
        "kind": kind,
        "status": "queued",
        "ip": ip,
        "created_at": now,
        "updated_at": now,
        "bytes_in": len(blob),
        "input_name": filename,
        "options": options,
        "preset": options.get("preset"),
        "languages": options.get("lang"),
    }
    put_job(r, record)
    mark_running(r, ip, job_id)
    log.info(json.dumps({"job_id": job_id, "kind": kind, "event": "enqueued", "bytes": len(blob)}))

    try:
        queue = Queue(settings.queue_name, connection=r)
        retry = Retry(max=1) if kind in LIGHT_KINDS else None
        queue.enqueue(
            "worker.run_job",
            job_id,
            job_timeout=TIMEOUTS[kind],
            result_ttl=settings.job_ttl_seconds,
            failure_ttl=settings.fail_ttl_seconds,
            retry=retry,
        )
    except Exception as exc:  # noqa: BLE001
        clear_running(r, ip, job_id)
        purge_job(r, job_id)
        log.exception(json.dumps({"job_id": job_id, "kind": kind, "event": "enqueue_failed"}))
        raise HTTPException(503, {"error": "job queue unavailable"}) from exc
    return JSONResponse(public_job(record), status_code=202)


@app.get("/api/jobs/{job_id}")
def read_job(job_id: str) -> dict:
    job = get_job(redis_client(), job_id)
    if not job:
        raise HTTPException(404, {"error": "ticket not found or already deleted"})
    return public_job(job)


@app.get("/api/jobs/{job_id}/download")
def download_job(job_id: str, request: Request):
    r = redis_client()
    job = get_job(r, job_id)
    if not job:
        raise HTTPException(404, {"error": "ticket not found or already deleted"})
    if job.get("status") != "done":
        raise HTTPException(409, {"error": "job is not ready", "status": job.get("status")})
    out = job.get("output_path")
    path = Path(out) if out else job_dir(job_id) / "output.bin"
    if not path.is_file():
        raise HTTPException(410, {"error": "file already deleted"})
    name = job.get("download_name") or path.name
    media = DOWNLOAD_TYPES.get(job["kind"], "application/octet-stream")

    def after() -> None:
        ip = job.get("ip") or client_ip(request)
        clear_running(r, ip, job_id)
        purge_job(r, job_id)

    return _DeleteAfterFileResponse(path, filename=name, media_type=media, after=after)


class _DeleteAfterFileResponse(FileResponse):
    def __init__(self, *args, after=None, **kwargs):
        super().__init__(*args, **kwargs)
        self._after = after

    async def __call__(self, scope, receive, send) -> None:
        try:
            await super().__call__(scope, receive, send)
        finally:
            if self._after:
                try:
                    self._after()
                except Exception as exc:  # noqa: BLE001
                    log.warning("post-download purge failed: %s", exc)


@app.delete("/api/jobs/{job_id}")
def drop_job(job_id: str) -> Response:
    r = redis_client()
    job = get_job(r, job_id)
    if job:
        clear_running(r, job.get("ip") or "", job_id)
    purge_job(r, job_id)
    return Response(status_code=204)
