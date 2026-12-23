from __future__ import annotations

import zipfile
from pathlib import Path

from .common import EngineError, Result, assert_page_cap, first_input, run_cmd


def run_images(job_dir: Path, options: dict, timeout: int) -> Result:
    src = first_input(job_dir)
    if src.suffix.lower() != ".pdf":
        raise EngineError("page export needs a PDF")
    assert_page_cap(src)
    try:
        dpi = int(options.get("dpi") or 110)
    except (TypeError, ValueError):
        dpi = 110
    dpi = max(72, min(150, dpi))
    fmt = (options.get("format") or "png").strip().lower()
    if fmt not in {"png", "jpeg", "jpg"}:
        raise EngineError("format must be png or jpeg")
    if fmt == "jpg":
        fmt = "jpeg"
    prefix = job_dir / "page"
    flag = "-png" if fmt == "png" else "-jpeg"
    cmd = ["pdftoppm", "-q", flag]
    if fmt == "jpeg":
        cmd.extend(["-jpegopt", "quality=82"])
    cmd.extend(["-r", str(dpi), str(src), str(prefix)])
    run_cmd(cmd, timeout=timeout)
    pages = sorted(job_dir.glob("page*.png")) + sorted(job_dir.glob("page*.jpg"))
    pages = [p for p in pages if p.is_file()]
    if not pages:
        raise EngineError("no pages were rendered")
    out = job_dir / "pages.zip"
    with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for page in pages:
            archive.write(page, arcname=page.name)
    return Result(
        output=out,
        download_name=f"pages-{dpi}dpi.zip",
        warning=f"{len(pages)} page image{'s' if len(pages) != 1 else ''} at {dpi} dpi.",
    )
