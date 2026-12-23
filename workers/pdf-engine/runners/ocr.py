from __future__ import annotations

import subprocess
from pathlib import Path

from .common import EngineError, Result, first_input, run_cmd


def _ghostscript_allows_skip_text() -> bool:
    """OCRmyPDF blocks --skip-text on Ghostscript 10.0.0 through 10.02.0."""
    try:
        proc = subprocess.run(
            ["gs", "--version"],
            capture_output=True,
            text=True,
            timeout=10,
            check=False,
        )
        raw = (proc.stdout or proc.stderr or "").strip().split()[0]
        parts = [int(bit) for bit in raw.split(".")[:3]]
        while len(parts) < 3:
            parts.append(0)
        major, minor, patch = parts[0], parts[1], parts[2]
        if major != 10:
            return True
        if minor > 2:
            return True
        if minor == 2 and patch >= 1:
            return True
        return False
    except (IndexError, ValueError, FileNotFoundError, subprocess.TimeoutExpired):
        return False

IMAGE_SUFFIX = {".jpg", ".jpeg", ".png", ".tif", ".tiff", ".webp"}


def run_ocr(job_dir: Path, options: dict, timeout: int) -> Result:
    src = first_input(job_dir)
    pdf_in = src
    if src.suffix.lower() in IMAGE_SUFFIX:
        pdf_in = job_dir / "from-photo.pdf"
        run_cmd(["img2pdf", str(src), "-o", str(pdf_in)], timeout=min(30, timeout))
    elif src.suffix.lower() != ".pdf":
        raise EngineError("OCR accepts PDF or a still image")

    out = job_dir / "searchable.pdf"
    lang = options.get("lang") or "eng"
    cmd = [
        "ocrmypdf",
        "--jobs",
        "4",
        "--optimize",
        "0",
        "--output-type",
        "pdf",
        "-l",
        lang,
        str(pdf_in),
        str(out),
    ]
    if options.get("force_ocr"):
        cmd.insert(1, "--force-ocr")
    elif _ghostscript_allows_skip_text():
        cmd.insert(1, "--skip-text")
    run_cmd(cmd, timeout=timeout)
    if not out.is_file() or out.stat().st_size < 8:
        raise EngineError("OCR produced no PDF")
    return Result(output=out, download_name="searchable.pdf")
