import io

from docx import Document
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.main import app
from app.services.auth_service import auth_store

client = TestClient(app)


def _make_docx(lines: list[str]) -> bytes:
    doc = Document()
    for line in lines:
        doc.add_paragraph(line)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def test_full_registered_user_workflow_sequence() -> None:
    auth_store.clear()

    # 1. Signup & Login
    signup = client.post(
        "/api/v1/auth/signup",
        json={
            "name": "E2E User",
            "email": "e2e@example.com",
            "password": "Password123",
        },
    )
    assert signup.status_code == 201
    token = signup.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Resume Parse
    docx_bytes = _make_docx(
        [
            "E2E User",
            "Skills",
            "Python, FastAPI, PostgreSQL, Docker",
            "Experience",
            "Built REST APIs at Acme.",
        ]
    )
    resume_resp = client.post(
        "/api/v1/resume/parse",
        files={
            "file": (
                "e2e_resume.docx",
                docx_bytes,
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            )
        },
        headers=headers,
    )
    assert resume_resp.status_code == 200
    resume_text = resume_resp.json()["cleaned_text"]

    # 3. Job Parse
    job_resp = client.post(
        "/api/v1/job/parse",
        json={"text": "Required: Python, FastAPI, Docker, Kubernetes"},
        headers=headers,
    )
    assert job_resp.status_code == 200
    job_text = job_resp.json()["cleaned_text"]

    # 4. Match
    match_resp = client.post(
        "/api/v1/match",
        json={"resume_text": resume_text, "job_text": job_text},
        headers=headers,
    )
    assert match_resp.status_code == 200
    analysis_id = match_resp.json()["analysis_id"]
    assert analysis_id

    # 5. Explain & Skill Gaps
    assert client.get(f"/api/v1/explain/{analysis_id}", headers=headers).status_code == 200
    assert client.get(f"/api/v1/skill-gaps/{analysis_id}", headers=headers).status_code == 200

    # 6. Fairness Audit & Models
    assert (
        client.post(
            "/api/v1/fairness-audit",
            json={"resume_text": resume_text, "job_text": job_text},
            headers=headers,
        ).status_code
        == 200
    )
    assert client.get("/api/v1/models").status_code == 200
    assert client.get("/api/v1/models/metrics").status_code == 200

    # 7. Logout & Token Invalidation
    assert client.post("/api/v1/auth/logout", headers=headers).status_code == 200
    assert client.get("/api/v1/auth/me", headers=headers).status_code == 401


def test_oversized_upload_rejected() -> None:
    settings = get_settings()
    oversized = b"a" * (settings.max_upload_size_bytes + 1)
    resp = client.post(
        "/api/v1/resume/parse",
        files={"file": ("big.pdf", oversized, "application/pdf")},
    )
    assert resp.status_code == 413
