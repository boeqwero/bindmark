from __future__ import annotations

from pathlib import Path

from pptx import Presentation

from .common import EngineError, Result, assert_page_cap, first_input, run_cmd


def run_pptx(job_dir: Path, options: dict, timeout: int) -> Result:
    src = first_input(job_dir)
    if src.suffix.lower() != ".pdf":
        raise EngineError("PDF to PowerPoint needs a PDF")
    assert_page_cap(src)
    prefix = job_dir / "slide"
    run_cmd(
        ["pdftoppm", "-q", "-jpeg", "-jpegopt", "quality=82", "-r", "110", str(src), str(prefix)],
        timeout=timeout,
    )
    images = sorted(job_dir.glob("slide*.jpg"))
    if not images:
        raise EngineError("no pages were rendered")
    deck = Presentation()
    blank = deck.slide_layouts[6]
    width = deck.slide_width
    height = deck.slide_height
    for image in images:
        slide = deck.slides.add_slide(blank)
        slide.shapes.add_picture(str(image), 0, 0, width=width, height=height)
    out = job_dir / "slides.pptx"
    deck.save(str(out))
    return Result(
        output=out,
        download_name="slides.pptx",
        warning="Each PDF page is one image slide. Text is not editable.",
    )
