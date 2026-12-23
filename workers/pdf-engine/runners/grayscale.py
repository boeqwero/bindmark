from __future__ import annotations

from pathlib import Path

from .common import EngineError, Result, first_input, run_cmd


def run_grayscale(job_dir: Path, options: dict, timeout: int) -> Result:
    src = first_input(job_dir)
    if src.suffix.lower() != ".pdf":
        raise EngineError("grayscale needs a PDF")
    out = job_dir / "grayscale.pdf"
    run_cmd(
        [
            "gs",
            "-sDEVICE=pdfwrite",
            "-dNOPAUSE",
            "-dQUIET",
            "-dBATCH",
            "-dSAFER",
            "-sColorConversionStrategy=Gray",
            "-dProcessColorModel=/DeviceGray",
            "-dCompatibilityLevel=1.4",
            f"-sOutputFile={out}",
            str(src),
        ],
        timeout=timeout,
    )
    if not out.is_file():
        raise EngineError("Ghostscript produced no grayscale PDF")
    return Result(
        output=out,
        download_name="grayscale.pdf",
        warning="Color is converted to gray. Spot colors and some images can shift.",
    )
