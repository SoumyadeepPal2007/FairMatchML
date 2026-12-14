from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.main import app

client = TestClient(app)


def test_health_check() -> None:
    """Verify the health endpoint returns expected metadata and status."""
    settings = get_settings()
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json() == {
        "name": settings.app_name,
        "status": "ok",
        "version": settings.app_version,
    }


def test_docs_endpoint() -> None:
    """Verify Swagger documentation loads successfully."""
    response = client.get("/docs")
    assert response.status_code == 200


def test_root_endpoint() -> None:
    """Verify GET / and HEAD / return 200 OK without exposing secrets."""
    settings = get_settings()
    get_resp = client.get("/")
    assert get_resp.status_code == 200
    assert get_resp.json() == {
        "name": settings.app_name,
        "version": settings.app_version,
        "status": "ok",
        "message": "FairMatchML API is running.",
    }
    head_resp = client.head("/")
    assert head_resp.status_code == 200
