from __future__ import annotations

from pathlib import Path

from .common import EngineError, Result, first_input, run_cmd


def run_protect(job_dir: Path, options: dict, timeout: int) -> Result:
    src = first_input(job_dir)
    if src.suffix.lower() != ".pdf":
        raise EngineError("protect needs a PDF")
    secret = job_dir / ".password"
    password = ""
    if secret.is_file():
        password = secret.read_text(encoding="utf-8", errors="replace").strip("\n")
        secret.unlink(missing_ok=True)
    if not password:
        raise EngineError("Set a password to lock this PDF. Bindmark will not invent one.")
    if len(password) > 128:
        raise EngineError("That password is too long.")
    out = job_dir / "protected.pdf"
    printing = "none" if options.get("deny_print") else "full"
    modify = "none" if options.get("deny_modify", True) else "all"
    extract = "n" if options.get("deny_extract", True) else "y"
    try:
        run_cmd(
            [
                "qpdf",
                "--encrypt",
                password,
                password,
                "256",
                f"--print={printing}",
                f"--modify={modify}",
                f"--extract={extract}",
                "--",
                str(src),
                str(out),
            ],
            timeout=timeout,
        )
    except EngineError as exc:
        raise EngineError("qpdf could not encrypt this PDF. It may already be locked.") from exc
    if not out.is_file():
        raise EngineError("protect produced no PDF")
    return Result(
        output=out,
        download_name="protected.pdf",
        warning="AES-256 user password. Keep the password; Bindmark cannot open this file later without it.",
    )
