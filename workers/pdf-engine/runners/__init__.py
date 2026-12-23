from .compress import run_compress
from .docx import run_docx
from .extractimg import run_extractimg
from .flatten import run_flatten
from .grayscale import run_grayscale
from .images import run_images
from .ocr import run_ocr
from .office import run_office
from .pdfa import run_pdfa
from .pptx import run_pptx
from .protect import run_protect
from .repair import run_repair
from .tables import run_tables
from .text import run_text
from .unlock import run_unlock

__all__ = [
    "run_ocr",
    "run_tables",
    "run_compress",
    "run_docx",
    "run_images",
    "run_unlock",
    "run_flatten",
    "run_repair",
    "run_pdfa",
    "run_grayscale",
    "run_extractimg",
    "run_text",
    "run_protect",
    "run_office",
    "run_pptx",
]
