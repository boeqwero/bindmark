import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT.parent / "web"
sys.path.insert(0, str(ROOT))

os.environ.setdefault("REDIS_URL", "fakeredis://")
os.environ.setdefault("WEB_DIR", str(WEB))
os.environ.setdefault("JOB_DIR", "/tmp/pdfpaywallfree-jobs")
os.environ.setdefault("MAX_UPLOAD_BYTES", "1048576")

from app.main import app  # noqa: E402
from app.store import redis_client  # noqa: E402


@pytest.fixture
def client(tmp_path, monkeypatch):
    from app import settings as settings_mod

    settings_mod.settings.job_dir = str(tmp_path / "jobs")
    settings_mod.settings.web_dir = str(WEB)
    Path(settings_mod.settings.job_dir).mkdir(parents=True, exist_ok=True)
    redis_client().flushall()
    with TestClient(app) as test_client:
        yield test_client
