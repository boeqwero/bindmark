from __future__ import annotations

from pathlib import Path

from .common import EngineError, Result, first_input, run_cmd


def run_pdfa(job_dir: Path, options: dict, timeout: int) -> Result:
    src = first_input(job_dir)
    if src.suffix.lower() != ".pdf":
        raise EngineError("PDF/A conversion needs a PDF")
    level = str(options.get("pdfa") or "2")
    if level not in {"1", "2", "3"}:
        level = "2"
    out = job_dir / "pdfa.pdf"
    run_cmd(
        [
            "gs",
            "-sDEVICE=pdfwrite",
            "-dNOPAUSE",
            "-dQUIET",
            "-dBATCH",
            "-dSAFER",
            f"-dPDFA={level}",
            "-dPDFACompatibilityPolicy=1",
            "-sColorConversionStrategy=RGB",
            "-dCompatibilityLevel=1.7",
            f"-sOutputFile={out}",
            str(src),
        ],
        timeout=timeout,
    )
    if not out.is_file():
        raise EngineError("Ghostscript produced no PDF/A file")
    return Result(
        output=out,
        download_name="archive.pdf",
        warning=(
            f"This is Ghostscript PDF/A-{level}b without a custom ICC profile. "
            "Some archives still want a validator pass; check the file before you deposit it."
        ),
    )
