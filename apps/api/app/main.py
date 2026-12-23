from __future__ import annotations

import asyncio
import logging
import shutil
import time
import uuid
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, JSONResponse, Response
from redis.exceptions import RedisError
from rq import Queue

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
from .store import KINDS, get_job, public_job, put_job, redis_client

log = logging.getLogger("api")
logging.basicConfig(level=logging.INFO)

TIMEOUTS = {
    "ocr": 300,
    "tables": 300,
    "compress": 90,
    "docx": 120,
}

DOWNLOAD_TYPES = {
    "ocr": "application/pdf",
    "compress": "application/pdf",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "tables": "application/zip",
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


app = FastAPI(title="PDFPaywallFree", version=settings.version, lifespan=lifespan)


def _web() -> Path:
    return Path(settings.web_dir)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Cache-Control"] = "no-store"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; img-src 'self' data:; style-src 'self'; "
        "script-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'"
    )
    return response


@app.get("/health")
def health() -> dict:
    redis_ok = False
    try:
        redis_ok = bool(redis_client().ping())
    except RedisError:
        redis_ok = False
    disk = shutil.disk_usage(settings.job_dir)
    return {
        "ok": redis_ok,
        "redis": redis_ok,
        "version": settings.version,
        "disk_free_mb": disk.free // (1024 * 1024),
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


@app.get("/api/languages")
def languages() -> dict:
    return {
        "installed": ["eng", "osd", "fra", "deu", "spa", "por", "ita"],
        "default": "eng",
        "hint": "Combine with plus, for example eng+fra",
    }


@app.post("/api/jobs")
async def create_job(
    request: Request,
    kind: str = Form(...),
    file: UploadFile = File(...),
    lang: str = Form("eng"),
    preset: str = Form("balanced"),
    force_ocr: str = Form("0"),
):
    kind = (kind or "").strip().lower()
    if kind not in KINDS:
        raise HTTPException(400, {"error": "kind must be ocr, tables, compress, or docx"})

    filename = sanitize_filename(file.filename or "upload.pdf")
    head = await file.read(16)
    rest = await file.read(settings.max_upload_bytes + 1)
    blob = head + rest
    sniffed = check_upload(kind, filename, len(blob), head)
    options: dict = {}
    if kind == "ocr":
        options["lang"] = check_lang(lang)
        options["force_ocr"] = force_ocr in {"1", "true", "on", "yes"}
    if kind == "tables":
        options["lang"] = check_lang(lang)
    if kind == "compress":
        options["preset"] = check_preset(preset)

    r = redis_client()
    ip = client_ip(request)
    rate_limit(r, ip)

    job_id = uuid.uuid4().hex
    dest = job_dir(job_id)
    dest.mkdir(parents=True, exist_ok=True)
    suffix = Path(filename).suffix.lower() or (".pdf" if sniffed == "pdf" else ".bin")
    input_path = dest / f"input{suffix}"
    input_path.write_bytes(blob)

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

    try:
        queue = Queue(settings.queue_name, connection=r)
        queue.enqueue(
            "worker.run_job",
            job_id,
            job_timeout=TIMEOUTS[kind],
            result_ttl=settings.job_ttl_seconds,
            failure_ttl=settings.fail_ttl_seconds,
        )
    except Exception as exc:  # noqa: BLE001
        clear_running(r, ip, job_id)
        purge_job(r, job_id)
        log.exception("enqueue failed")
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
