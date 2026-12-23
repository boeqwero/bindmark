from __future__ import annotations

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
