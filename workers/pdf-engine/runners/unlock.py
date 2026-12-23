from __future__ import annotations

import subprocess
from pathlib import Path

from .common import EngineError, Result, assert_page_cap, first_input, run_cmd


def _is_encrypted(src: Path) -> bool:
    try:
        proc = subprocess.run(
            ["qpdf", "--is-encrypted", str(src)],
            capture_output=True,
            text=True,
            timeout=20,
            check=False,
        )
    except subprocess.TimeoutExpired as exc:
        raise EngineError("engine timed out after 20s") from exc
    return proc.returncode == 0


def run_unlock(job_dir: Path, options: dict, timeout: int) -> Result:
    src = first_input(job_dir)
    if src.suffix.lower() != ".pdf":
        raise EngineError("unlock needs a PDF")
    out = job_dir / "unlocked.pdf"
    secret = job_dir / ".password"
    password = ""
    if secret.is_file():
        password = secret.read_text(encoding="utf-8", errors="replace").strip("\n")
        secret.unlink(missing_ok=True)

    encrypted = True
    try:
        encrypted = _is_encrypted(src)
    except EngineError as exc:
        message = str(exc).lower()
        if "invalid password" in message or "password" in message:
            encrypted = True
        else:
            raise

    if not encrypted:
        run_cmd(["qpdf", "--warning-exit-0", str(src), str(out)], timeout=timeout)
        return Result(
            output=out,
            download_name="unlocked.pdf",
            warning="This PDF was not encrypted. The copy is unchanged.",
        )

    if not password:
        raise EngineError(
            "This PDF is encrypted. Bindmark does not guess or crack passwords. "
            "Use the password you already have, or ask the owner for an open copy."
        )

    pass_file = job_dir / ".qpdf-pass"
    try:
        pass_file.write_text(password, encoding="utf-8")
        run_cmd(
            [
                "qpdf",
                f"--password-file={pass_file}",
                "--decrypt",
                str(src),
                str(out),
            ],
            timeout=timeout,
        )
    except EngineError as exc:
        raise EngineError(
            "That password did not open this PDF. Bindmark will not try other passwords."
        ) from exc
    finally:
        pass_file.unlink(missing_ok=True)

    if not out.is_file():
        raise EngineError("unlock produced no PDF")
    assert_page_cap(out)
    return Result(
        output=out,
        download_name="unlocked.pdf",
        warning="Owner restrictions were removed with the password you supplied. Keep the file private.",
    )
