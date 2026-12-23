from __future__ import annotations

from pathlib import Path

from .common import EngineError, Result, first_input, run_cmd

PRESETS = {
    "email": [
        "-dPDFSETTINGS=/screen",
        "-dColorImageResolution=72",
        "-dGrayImageResolution=72",
        "-dMonoImageResolution=72",
        "-dColorImageDownsampleType=/Average",
        "-dJPEGQ=40",
    ],
    "balanced": [
        "-dPDFSETTINGS=/ebook",
        "-dColorImageResolution=150",
        "-dGrayImageResolution=150",
        "-dMonoImageResolution=150",
        "-dColorImageDownsampleType=/Bicubic",
        "-dJPEGQ=70",
    ],
    "print": [
        "-dPDFSETTINGS=/printer",
        "-dColorImageResolution=300",
        "-dGrayImageResolution=300",
        "-dMonoImageResolution=300",
        "-dJPEGQ=90",
    ],
}


def run_compress(job_dir: Path, options: dict, timeout: int) -> Result:
    src = first_input(job_dir)
    if src.suffix.lower() != ".pdf":
        raise EngineError("compression needs a PDF")
    preset = options.get("preset") or "balanced"
    flags = PRESETS.get(preset)
    if not flags:
        raise EngineError("unknown compression preset")
    out = job_dir / "compressed.pdf"
    cmd = [
        "gs",
        "-sDEVICE=pdfwrite",
        "-dCompatibilityLevel=1.4",
        "-dNOPAUSE",
        "-dQUIET",
        "-dBATCH",
        "-dSAFER",
        "-dNumRenderingThreads=4",
        "-dDetectDuplicateImages=true",
        "-dCompressFonts=true",
        "-dSubsetFonts=true",
        *flags,
        f"-sOutputFile={out}",
        str(src),
    ]
    run_cmd(cmd, timeout=timeout)
    if not out.is_file():
        raise EngineError("Ghostscript produced no PDF")
    warning = None
    if out.stat().st_size >= src.stat().st_size:
        warning = (
            "Compressed file is not smaller than the original. "
            "This PDF may already be optimized, or the print preset kept full resolution."
        )
    return Result(output=out, download_name=f"compressed-{preset}.pdf", warning=warning)
