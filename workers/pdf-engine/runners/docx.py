from __future__ import annotations

from pathlib import Path

from pypdf import PdfReader

from .common import EngineError, Result, first_input


def _looks_scanned(path: Path) -> tuple[bool, str]:
    try:
        reader = PdfReader(str(path))
    except Exception as exc:  # noqa: BLE001
        raise EngineError(f"could not read PDF: {exc}") from exc
    pages = len(reader.pages)
    if pages == 0:
        return True, "PDF has no pages"
    text_len = 0
    for page in reader.pages:
        text_len += len((page.extract_text() or "").strip())
    avg = text_len / pages
    if avg < 40:
        return True, f"about {avg:.0f} selectable characters per page"
    return False, f"about {avg:.0f} selectable characters per page"


def run_docx(job_dir: Path, options: dict, timeout: int) -> Result:
    src = first_input(job_dir)
    if src.suffix.lower() != ".pdf":
        raise EngineError("Word conversion needs a PDF")
    scanned, detail = _looks_scanned(src)
    out = job_dir / "editable.docx"
    from pdf2docx import Converter

    converter = Converter(str(src))
    try:
        converter.convert(str(out), start=0, end=None)
    finally:
        converter.close()
    if not out.is_file() or out.stat().st_size < 64:
        raise EngineError("Word conversion produced an empty file")
    warning = None
    if scanned:
        warning = (
            "This PDF looks scanned ("
            + detail
            + "). The Word file may be mostly images. "
            "Run Searchable PDF first, then convert again."
        )
    return Result(output=out, download_name="editable.docx", warning=warning)
