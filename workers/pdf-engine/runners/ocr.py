from __future__ import annotations

from pathlib import Path

from .common import EngineError, Result, first_input, run_cmd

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
    else:
        cmd.insert(1, "--skip-text")
    run_cmd(cmd, timeout=timeout)
    if not out.is_file() or out.stat().st_size < 8:
        raise EngineError("OCR produced no PDF")
    return Result(output=out, download_name="searchable.pdf")
