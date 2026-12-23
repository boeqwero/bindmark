from pathlib import Path

from starlette.requests import Request

from app.limits import client_ip
from app.purge import purge_job, sweep
from app.store import put_job, redis_client

MIN_PDF = b"%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"


def _request(headers):
    encoded = [(key.lower().encode(), value.encode()) for key, value in headers.items()]
    return Request(
        {
            "type": "http",
            "http_version": "1.1",
            "method": "GET",
            "scheme": "http",
            "path": "/",
            "raw_path": b"/",
            "query_string": b"",
            "headers": encoded,
            "client": ("127.0.0.1", 123),
            "server": ("test", 80),
        }
    )


def test_client_ip_prefers_cloudflare():
    request = _request({"cf-connecting-ip": "203.0.113.9", "x-forwarded-for": "198.51.100.1"})
    assert client_ip(request) == "203.0.113.9"


def test_client_ip_skips_workers_subrequest_address():
    request = _request(
        {
            "cf-connecting-ip": "2a06:98c0:3600::103",
            "x-forwarded-for": "203.0.113.9",
        }
    )
    assert client_ip(request) == "203.0.113.9"


def test_health(client):
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["ok"] is True
    assert body["redis"] is True
    assert "max_upload_bytes" in body


def test_index_serves_workbench(client):
    response = client.get("/")
    assert response.status_code == 200
    assert "PDFPaywallFree" in response.text


def test_accepts_small_pdf(client):
    response = client.post(
        "/api/jobs",
        data={"kind": "compress", "preset": "balanced"},
        files={"file": ("a.pdf", MIN_PDF, "application/pdf")},
    )
    assert response.status_code == 202
    body = response.json()
    assert body["status"] == "queued"
    assert body["kind"] == "compress"
    listed = client.get(f"/api/jobs/{body['id']}")
    assert listed.status_code == 200


def test_rejects_unknown_kind(client):
    response = client.post(
        "/api/jobs",
        data={"kind": "merge"},
        files={"file": ("a.pdf", MIN_PDF, "application/pdf")},
    )
    assert response.status_code == 400


def test_rejects_oversize(client, monkeypatch):
    from app import settings as settings_mod

    settings_mod.settings.max_upload_bytes = 1024
    blob = MIN_PDF + b"x" * 2000
    response = client.post(
        "/api/jobs",
        data={"kind": "compress"},
        files={"file": ("fat.pdf", blob, "application/pdf")},
    )
    assert response.status_code == 413
    assert response.json()["detail"]["error"] == "file too large"


def test_rejects_image_for_compress(client):
    png = b"\x89PNG\r\n\x1a\n" + b"\x00" * 32
    response = client.post(
        "/api/jobs",
        data={"kind": "compress"},
        files={"file": ("pic.png", png, "image/png")},
    )
    assert response.status_code == 400


def test_missing_job_is_404(client):
    response = client.get("/api/jobs/does-not-exist")
    assert response.status_code == 404


def test_purge_deletes_files_and_record(client, tmp_path):
    r = redis_client()
    job_id = "abc123deadbeef"
    folder = tmp_path / "jobs" / job_id
    folder.mkdir(parents=True)
    (folder / "input.pdf").write_bytes(MIN_PDF)
    put_job(r, {"id": job_id, "status": "done", "kind": "compress"})
    purge_job(r, job_id)
    assert not folder.exists()
    assert r.get(f"job:{job_id}") is None


def test_sweep_removes_expired(tmp_path, monkeypatch):
    from app import settings as settings_mod

    settings_mod.settings.job_dir = str(tmp_path / "jobs")
    settings_mod.settings.job_ttl_seconds = 1
    r = redis_client()
    r.flushall()
    job_id = "oldjob"
    folder = Path(settings_mod.settings.job_dir) / job_id
    folder.mkdir(parents=True)
    (folder / "out.pdf").write_bytes(MIN_PDF)
    put_job(
        r,
        {
            "id": job_id,
            "status": "done",
            "kind": "compress",
            "created_at": 1,
            "updated_at": 1,
        },
    )
    removed = sweep(r)
    assert removed >= 1
    assert not folder.exists()
