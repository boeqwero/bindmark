from __future__ import annotations

import zipfile
from pathlib import Path

from .common import EngineError, Result, assert_page_cap, first_input, run_cmd


def run_text(job_dir: Path, options: dict, timeout: int) -> Result:
    src = first_input(job_dir)
    if src.suffix.lower() != ".pdf":
        raise EngineError("text extract needs a PDF")
    assert_page_cap(src)
    txt = job_dir / "document.txt"
    run_cmd(["pdftotext", "-layout", str(src), str(txt)], timeout=timeout)
    if not txt.is_file():
        raise EngineError("pdftotext produced no file")
    raw = txt.read_text(encoding="utf-8", errors="replace")
    pages = raw.split("\f")
    md_parts = []
    for index, page in enumerate(pages, start=1):
        body = page.strip("\n")
        if not body.strip():
            continue
        md_parts.append(f"## Page {index}\n\n{body}")
    markdown = "\n\n".join(md_parts).strip() + ("\n" if md_parts else "")
    md = job_dir / "document.md"
    md.write_text(markdown, encoding="utf-8")
    out = job_dir / "text.zip"
    with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        archive.write(txt, arcname="document.txt")
        archive.write(md, arcname="document.md")
    warning = None
    if not raw.strip():
        warning = (
            "The text files are empty. This PDF may be a scan. Run Searchable PDF first."
        )
    else:
        warning = (
            "Plain text from Poppler. Layout is approximate. Scanned pages need OCR first."
        )
    return Result(output=out, download_name="text.zip", warning=warning)
