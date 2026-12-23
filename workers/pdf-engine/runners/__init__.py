from .compress import run_compress
from .docx import run_docx
from .flatten import run_flatten
from .images import run_images
from .ocr import run_ocr
from .tables import run_tables
from .unlock import run_unlock

__all__ = [
    "run_ocr",
    "run_tables",
    "run_compress",
    "run_docx",
    "run_images",
    "run_unlock",
    "run_flatten",
]
