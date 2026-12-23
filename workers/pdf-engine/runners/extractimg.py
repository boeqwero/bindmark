from __future__ import annotations

import zipfile
from pathlib import Path

from .common import EngineError, Result, assert_page_cap, first_input, run_cmd


def run_extractimg(job_dir: Path, options: dict, timeout: int) -> Result:
    src = first_input(job_dir)
    if src.suffix.lower() != ".pdf":
        raise EngineError("image extract needs a PDF")
    assert_page_cap(src)
    prefix = job_dir / "img"
    run_cmd(["pdfimages", "-all", str(src), str(prefix)], timeout=timeout)
    images = sorted(
        p
        for p in job_dir.iterdir()
        if p.is_file() and p.name.startswith("img") and p.suffix.lower() not in {".pdf", ".zip"}
    )
    if not images:
        raise EngineError(
            "No embedded images were found. Use PDF to images if you want a picture of each page."
        )
    out = job_dir / "images.zip"
    with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for image in images:
            archive.write(image, arcname=image.name)
    return Result(
        output=out,
        download_name="embedded-images.zip",
        warning=(
            f"{len(images)} embedded image{'s' if len(images) != 1 else ''}. "
            "This is not a page raster; vector-only pages yield nothing."
        ),
    )
