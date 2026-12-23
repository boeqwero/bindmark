from __future__ import annotations

import json
import logging
import os
import time
import traceback
from pathlib import Path

from redis import Redis

from runners import (
    run_compress,
    run_docx,
    run_extractimg,
    run_flatten,
    run_grayscale,
    run_images,
    run_ocr,
    run_office,
    run_pdfa,
    run_pptx,
    run_protect,
    run_repair,
    run_tables,
    run_text,
    run_unlock,
)
from runners.common import EngineError, assert_page_cap

log = logging.getLogger("pdf-engine")
logging.basicConfig(level=logging.INFO)

TIMEOUTS = {
    "ocr": 280,
    "tables": 280,
    "compress": 80,
    "docx": 110,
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

RUNNERS = {
    "ocr": run_ocr,
    "tables": run_tables,
    "compress": run_compress,
    "docx": run_docx,
    "images": run_images,
    "unlock": run_unlock,
    "flatten": run_flatten,
    "repair": run_repair,
    "pdfa": run_pdfa,
    "grayscale": run_grayscale,
    "extractimg": run_extractimg,
    "text": run_text,
    "protect": run_protect,
    "office": run_office,
    "pptx": run_pptx,
}


def _redis() -> Redis:
    return Redis.from_url(os.environ.get("REDIS_URL", "redis://127.0.0.1:6379/0"), decode_responses=True)


def _load(r: Redis, job_id: str) -> dict:
    raw = r.get(f"job:{job_id}")
    if not raw:
        raise EngineError("job record missing")
    return json.loads(raw)


def _save(r: Redis, job: dict) -> None:
    job["updated_at"] = time.time()
    r.set(f"job:{job['id']}", json.dumps(job))


def run_job(job_id: str) -> str:
    r = _redis()
    job = _load(r, job_id)
    job["status"] = "running"
    _save(r, job)
    kind = job.get("kind")
    log.info(json.dumps({"job_id": job_id, "kind": kind, "event": "start"}))
    runner = RUNNERS.get(kind)
    if not runner:
        job["status"] = "error"
        job["error"] = f"unknown kind {kind}"
        _save(r, job)
        return "error"
    job_dir = Path(os.environ.get("JOB_DIR", "/data/jobs")) / job_id
    try:
        src = next(iter(sorted(job_dir.glob("input.*"))), None)
        if src and src.suffix.lower() == ".pdf" and kind not in {"unlock", "office"}:
            assert_page_cap(src)
        result = runner(job_dir, job.get("options") or {}, TIMEOUTS.get(kind, 60))
        job["status"] = "done"
        job["output_path"] = str(result.output)
        job["download_name"] = result.download_name
        job["bytes_out"] = result.output.stat().st_size
        job["warning"] = result.warning
        job["error"] = None
        _save(r, job)
        log.info(json.dumps({"job_id": job_id, "kind": kind, "event": "done"}))
        return "done"
    except EngineError as exc:
        job["status"] = "error"
        job["error"] = str(exc)
        _save(r, job)
        log.info(json.dumps({"job_id": job_id, "kind": kind, "event": "error"}))
        return "error"
    except Exception as exc:  # noqa: BLE001
        log.exception(json.dumps({"job_id": job_id, "kind": kind, "event": "crash"}))
        job["status"] = "error"
        job["error"] = f"engine crashed: {exc}"[:800]
        job["trace"] = traceback.format_exc()[-2000:]
        _save(r, job)
        return "error"
    finally:
        ip = job.get("ip")
        if ip:
            r.srem(f"run:{ip}", job_id)
