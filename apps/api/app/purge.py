from __future__ import annotations

import logging
import shutil
import time
from pathlib import Path

from redis import Redis

from .settings import settings
from .store import JOB_PREFIX, delete_job, get_job

log = logging.getLogger("purge")


def job_dir(job_id: str) -> Path:
    return Path(settings.job_dir) / job_id


def wipe_job_files(job_id: str) -> None:
    path = job_dir(job_id)
    if path.exists():
        shutil.rmtree(path, ignore_errors=True)


def purge_job(r: Redis, job_id: str) -> None:
    wipe_job_files(job_id)
    delete_job(r, job_id)


def due_for_purge(job: dict, now: float) -> bool:
    status = job.get("status")
    updated = float(job.get("updated_at") or job.get("created_at") or 0)
    if status == "done":
        return now - updated >= settings.job_ttl_seconds
    if status == "error":
        return now - updated >= settings.fail_ttl_seconds
    if status in ("queued", "running"):
        return now - updated >= settings.job_ttl_seconds * 2
    return True


def sweep(r: Redis) -> int:
    removed = 0
    now = time.time()
    root = Path(settings.job_dir)
    root.mkdir(parents=True, exist_ok=True)
    for key in r.scan_iter(f"{JOB_PREFIX}*"):
        job_id = key.split(":", 1)[-1]
        job = get_job(r, job_id)
        if not job or due_for_purge(job, now):
            purge_job(r, job_id)
            removed += 1
    if root.exists():
        known = {p.name for p in root.iterdir() if p.is_dir()}
        for job_id in known:
            job = get_job(r, job_id)
            if not job:
                wipe_job_files(job_id)
                removed += 1
    return removed
