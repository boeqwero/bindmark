from __future__ import annotations

import os
import subprocess
from dataclasses import dataclass
from pathlib import Path


class EngineError(RuntimeError):
    pass


@dataclass
class Result:
    output: Path
    download_name: str
    warning: str | None = None


def max_pages() -> int:
    try:
        return max(1, int(os.environ.get("MAX_PAGES", "200")))
    except ValueError:
        return 200


def page_count(path: Path) -> int:
    proc = run_cmd(["qpdf", "--show-npages", str(path)], timeout=20)
    try:
        return int((proc.stdout or "0").strip().split()[0])
    except (TypeError, ValueError) as exc:
        raise EngineError("could not read page count") from exc


def assert_page_cap(path: Path) -> int:
    pages = page_count(path)
    cap = max_pages()
    if pages > cap:
        raise EngineError(f"this PDF has {pages} pages; the cap is {cap}")
    return pages


def run_cmd(cmd: list[str], timeout: int, cwd: Path | None = None) -> subprocess.CompletedProcess:
    try:
        proc = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            timeout=timeout,
            cwd=cwd,
            check=False,
        )
    except subprocess.TimeoutExpired as exc:
        raise EngineError(f"engine timed out after {timeout}s") from exc
    if proc.returncode != 0:
        err = (proc.stderr or proc.stdout or f"exit {proc.returncode}").strip()
        raise EngineError(err[-1200:])
    return proc


def first_input(job_dir: Path) -> Path:
    matches = sorted(job_dir.glob("input.*"))
    if not matches:
        raise EngineError("input file missing")
    return matches[0]
