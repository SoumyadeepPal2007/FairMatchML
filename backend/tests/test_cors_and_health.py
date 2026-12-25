import os
import subprocess
import sys
from pathlib import Path

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_root_health_endpoint() -> None:
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_v1_health_reports_database_type_without_secrets() -> None:
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["database"] in ("sqlite", "postgresql")


def test_production_refuses_sqlite_fallback_when_render_or_production() -> None:
    backend_dir = str(Path(__file__).resolve().parents[1])
    code = (
        "import sys; "
        f"sys.path.insert(0, {backend_dir!r}); "
        "from app.core.database import get_connection; "
        "get_connection()"
    )
    env = {**os.environ, "RENDER": "true", "DATABASE_URL": ""}
    proc = subprocess.run([sys.executable, "-c", code], env=env, capture_output=True, text=True, check=False)
    assert proc.returncode != 0
    assert "DATABASE_URL is not configured for production" in proc.stderr


def test_cors_allows_production_vercel_origin() -> None:
    for origin in (
        "https://fairmatchml-gamma.vercel.app",
        "https://v0-fairmatchml.vercel.app",
        "https://fair-match-ml.vercel.app",
    ):
        res = client.options(
            "/api/v1/auth/signup",
            headers={
                "Origin": origin,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "Authorization,Content-Type",
            },
        )
        assert res.status_code == 200
        assert res.headers.get("access-control-allow-origin") == origin


def test_cors_rejects_unapproved_origin() -> None:
    res = client.options(
        "/api/v1/auth/signup",
        headers={
            "Origin": "https://unapproved.example.com",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert res.headers.get("access-control-allow-origin") is None
