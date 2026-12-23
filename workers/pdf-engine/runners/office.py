from __future__ import annotations

from pathlib import Path

from .common import EngineError, Result, first_input, run_cmd

OFFICE = {".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx", ".odt", ".odp", ".ods", ".html", ".htm"}


def run_office(job_dir: Path, options: dict, timeout: int) -> Result:
    src = first_input(job_dir)
    if src.suffix.lower() not in OFFICE:
        raise EngineError("this job needs a Word, PowerPoint, Excel, or HTML file")
    out_dir = job_dir / "lo"
    out_dir.mkdir(exist_ok=True)
    run_cmd(
        [
            "soffice",
            "--headless",
            "--norestore",
            "--nolockcheck",
            "--convert-to",
            "pdf",
            "--outdir",
            str(out_dir),
            str(src),
        ],
        timeout=timeout,
    )
    pdfs = sorted(out_dir.glob("*.pdf"))
    if not pdfs:
        raise EngineError("LibreOffice produced no PDF")
    dest = job_dir / "office.pdf"
    dest.write_bytes(pdfs[0].read_bytes())
    return Result(
        output=dest,
        download_name=f"{src.stem}.pdf",
        warning="Converted with LibreOffice. Fonts and complex layout can shift.",
    )
