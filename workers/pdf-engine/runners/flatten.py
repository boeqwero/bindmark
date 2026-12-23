from __future__ import annotations

from pathlib import Path

from .common import EngineError, Result, assert_page_cap, first_input, run_cmd


def run_flatten(job_dir: Path, options: dict, timeout: int) -> Result:
    src = first_input(job_dir)
    if src.suffix.lower() != ".pdf":
        raise EngineError("flatten needs a PDF")
    assert_page_cap(src)
    out = job_dir / "flattened.pdf"
    try:
        run_cmd(
            ["qpdf", "--flatten-annotations=all", "--generate-appearances", str(src), str(out)],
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
                "-dPrinted=true",
                f"-sOutputFile={out}",
                str(src),
            ],
            timeout=timeout,
        )
    if not out.is_file():
        raise EngineError("flatten produced no PDF")
    return Result(
        output=out,
        download_name="flattened.pdf",
        warning="Annotations and form fields are baked into the page. They are no longer editable.",
    )
