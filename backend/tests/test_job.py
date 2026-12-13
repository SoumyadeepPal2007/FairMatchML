from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_parse_valid_job_description() -> None:
    raw = "  Senior Backend Engineer\r\n\r\n\r\nRequirements:\tPython, FastAPI  "
    response = client.post("/api/v1/job/parse", json={"text": raw})
    assert response.status_code == 200
    data = response.json()
    assert data["original_text"] == raw
    assert data["cleaned_text"] == "Senior Backend Engineer\n\nRequirements: Python, FastAPI"
    assert data["character_count"] == len(data["cleaned_text"])


def test_reject_empty_job_description() -> None:
    response = client.post("/api/v1/job/parse", json={"text": "   \n\t  "})
    assert response.status_code == 422


def test_reject_missing_job_text_field() -> None:
    response = client.post("/api/v1/job/parse", json={})
    assert response.status_code == 422
