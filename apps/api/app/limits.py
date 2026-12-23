from __future__ import annotations

import re
from pathlib import Path

from fastapi import HTTPException, Request
from redis import Redis

from .settings import settings
from .store import RATE_PREFIX, RUN_PREFIX

PDF_MAGIC = b"%PDF"
IMAGE_MAGIC = (
    b"\xff\xd8\xff",  # jpeg
    b"\x89PNG\r\n\x1a\n",
    b"II*\x00",
    b"MM\x00*",
)
LANG_RE = re.compile(r"^[a-z]{3}(\+[a-z]{3}){0,4}$")
SAFE_NAME = re.compile(r"[^A-Za-z0-9._-]+")

OCR_TABLE_SUFFIXES = {".pdf", ".jpg", ".jpeg", ".png", ".tif", ".tiff"}
PDF_SUFFIXES = {".pdf"}
OFFICE_SUFFIXES = {".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx", ".odt", ".odp", ".ods", ".html", ".htm"}
HTML_SUFFIXES = {".html", ".htm"}
OLE_MAGIC = b"\xd0\xcf\x11\xe0"

KIND_SUFFIXES = {
    "ocr": OCR_TABLE_SUFFIXES,
    "tables": OCR_TABLE_SUFFIXES,
    "compress": PDF_SUFFIXES,
    "docx": PDF_SUFFIXES,
    "images": PDF_SUFFIXES,
    "unlock": PDF_SUFFIXES,
    "flatten": PDF_SUFFIXES,
    "repair": PDF_SUFFIXES,
    "pdfa": PDF_SUFFIXES,
    "grayscale": PDF_SUFFIXES,
    "extractimg": PDF_SUFFIXES,
    "text": PDF_SUFFIXES,
    "protect": PDF_SUFFIXES,
    "office": OFFICE_SUFFIXES,
    "pptx": PDF_SUFFIXES,
}


# Cross-zone Worker subrequests overwrite CF-Connecting-IP with this address.
# https://developers.cloudflare.com/fundamentals/reference/http-headers/#cf-connecting-ip-in-worker-subrequests
WORKERS_SUBREQUEST_IPS = {"2a06:98c0:3600::103"}


def client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    forwarded_first = forwarded.split(",")[0].strip() if forwarded else ""
    cf = (request.headers.get("cf-connecting-ip") or "").strip()
    if cf and cf not in WORKERS_SUBREQUEST_IPS:
        return cf
    if forwarded_first:
        return forwarded_first
    if request.client:
        return request.client.host
    return "0.0.0.0"


def sanitize_filename(name: str) -> str:
    base = Path(name or "upload").name
    cleaned = SAFE_NAME.sub("_", base).strip("._") or "upload"
    return cleaned[:120]


def sniff_kind(head: bytes, suffix: str) -> str | None:
    if head.startswith(PDF_MAGIC) or suffix == ".pdf":
        if head.startswith(PDF_MAGIC):
            return "pdf"
        return None
    if any(head.startswith(m) for m in IMAGE_MAGIC):
        return "image"
    if head.startswith(OLE_MAGIC):
        return "office"
    if head.startswith(b"PK") and suffix in OFFICE_SUFFIXES:
        return "office"
    stripped = head.lstrip().lower()
    if suffix in HTML_SUFFIXES or stripped.startswith(b"<!doctype html") or stripped.startswith(b"<html"):
        return "html"
    return None


def check_upload(kind: str, filename: str, size: int, head: bytes) -> str:
    if size <= 0:
        raise HTTPException(400, {"error": "empty file"})
    if size > settings.max_upload_bytes:
        raise HTTPException(
            413,
            {
                "error": "file too large",
                "max_bytes": settings.max_upload_bytes,
            },
        )
    suffix = Path(filename).suffix.lower()
    allowed = KIND_SUFFIXES.get(kind)
    if not allowed or suffix not in allowed:
        raise HTTPException(
            400,
            {
                "error": "unsupported file type for this job",
                "kind": kind,
                "allowed": sorted(allowed or []),
            },
        )
    sniffed = sniff_kind(head, suffix)
    if kind in (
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
        "pptx",
    ) and sniffed != "pdf":
        raise HTTPException(400, {"error": "this job needs a PDF"})
    if kind == "office" and sniffed not in {"office", "html"}:
        raise HTTPException(400, {"error": "this job needs a Word, PowerPoint, Excel, or HTML file"})
    if sniffed is None:
        raise HTTPException(400, {"error": "file is not a PDF or a still image"})
    return sniffed


def check_lang(lang: str) -> str:
    value = (lang or "eng").strip().lower()
    if not LANG_RE.match(value):
        raise HTTPException(400, {"error": "language must look like eng or eng+fra"})
    return value


def check_preset(preset: str) -> str:
    value = (preset or "balanced").strip().lower()
    if value not in {"email", "balanced", "print"}:
        raise HTTPException(400, {"error": "preset must be email, balanced, or print"})
    return value


def rate_limit(r: Redis, ip: str) -> None:
    window_key = f"{RATE_PREFIX}{ip}"
    count = r.incr(window_key)
    if count == 1:
        r.expire(window_key, settings.rate_limit_window)
    if count > settings.rate_limit_jobs:
        raise HTTPException(
            429,
            {
                "error": "too many jobs from this address",
                "limit": settings.rate_limit_jobs,
                "window_seconds": settings.rate_limit_window,
            },
        )
    running = r.scard(f"{RUN_PREFIX}{ip}")
    if running >= settings.max_concurrent_per_ip:
        raise HTTPException(
            429,
            {"error": "a job is already running from this address"},
        )


def mark_running(r: Redis, ip: str, job_id: str) -> None:
    key = f"{RUN_PREFIX}{ip}"
    r.sadd(key, job_id)
    r.expire(key, settings.job_ttl_seconds + 120)


def clear_running(r: Redis, ip: str, job_id: str) -> None:
    r.srem(f"{RUN_PREFIX}{ip}", job_id)
