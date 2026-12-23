from __future__ import annotations

from pathlib import Path

from .common import EngineError, Result, first_input, run_cmd


def run_repair(job_dir: Path, options: dict, timeout: int) -> Result:
    src = first_input(job_dir)
    if src.suffix.lower() != ".pdf":
        raise EngineError("repair needs a PDF")
    out = job_dir / "repaired.pdf"
    warning = "qpdf rewrote the file. Open it and check the pages; a damaged PDF can still lose objects."
    try:
        run_cmd(
            ["qpdf", "--warning-exit-0", "--object-streams=generate", str(src), str(out)],
            timeout=timeout,
        )
    except EngineError:
        run_cmd(
            [
                "gs",
                "-sDEVICE=pdfwrite",
                "-dCompatibilityLevel=1.4",
                "-dNOPAUSE",
                "-dQUIET",
                "-dBATCH",
                "-dSAFER",
                f"-sOutputFile={out}",
                str(src),
            ],
            timeout=timeout,
        )
        warning = (
            "qpdf could not rewrite this file, so Ghostscript rebuilt it. "
            "Layout and annotations can change. Check the pages."
        )
    if not out.is_file() or out.stat().st_size <= 0:
        raise EngineError("repair produced no PDF")
    return Result(output=out, download_name="repaired.pdf", warning=warning)
