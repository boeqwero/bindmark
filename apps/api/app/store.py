from __future__ import annotations

import json
from typing import Any

from redis import Redis

from .settings import settings

JOB_PREFIX = "job:"
RATE_PREFIX = "rate:"
RUN_PREFIX = "run:"

KINDS = (
    "ocr",
    "tables",
    "compress",
    "docx",
    "images",
    "unlock",
    "flatten",
    "repair",
    "pdfa",
    "grayscale",
    "extractimg",
    "text",
    "protect",
    "office",
    "pptx",
)
LIGHT_KINDS = (
    "compress",
    "images",
    "unlock",
    "flatten",
    "repair",
    "pdfa",
    "grayscale",
    "extractimg",
    "text",
    "protect",
    "office",
    "pptx",
)
ACTIVE = ("queued", "running")
DONE = ("done", "error")


_fake = None


def redis_client() -> Redis:
    global _fake
    url = settings.redis_url
    if url.startswith("fakeredis"):
        if _fake is None:
            from fakeredis import FakeRedis

            _fake = FakeRedis(decode_responses=True)
        return _fake
    return Redis.from_url(url, decode_responses=True)


def job_key(job_id: str) -> str:
    return f"{JOB_PREFIX}{job_id}"


def put_job(r: Redis, job: dict[str, Any]) -> None:
    r.set(job_key(job["id"]), json.dumps(job))


def get_job(r: Redis, job_id: str) -> dict[str, Any] | None:
    raw = r.get(job_key(job_id))
    if not raw:
        return None
    return json.loads(raw)


def delete_job(r: Redis, job_id: str) -> None:
    r.delete(job_key(job_id))


def public_job(job: dict[str, Any]) -> dict[str, Any]:
    out = {
        "id": job["id"],
        "kind": job["kind"],
        "status": job["status"],
        "created_at": job.get("created_at"),
        "updated_at": job.get("updated_at"),
        "download_name": job.get("download_name"),
        "bytes_in": job.get("bytes_in"),
        "bytes_out": job.get("bytes_out"),
        "warning": job.get("warning"),
        "error": job.get("error"),
        "languages": job.get("languages"),
        "preset": job.get("preset"),
    }
    return {k: v for k, v in out.items() if v is not None}
