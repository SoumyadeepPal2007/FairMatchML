from io import BytesIO
from fastapi.testclient import TestClient
from docx import Document

from app.main import app

client = TestClient(app)


def _make_docx_bytes(text: str) -> bytes:
    doc = Document()
    for line in text.split("\n"):
        doc.add_paragraph(line)
    buf = BytesIO()
    doc.save(buf)
    return buf.getvalue()


def test_ats_check_docx_general_and_jd():
    resume_text = "\n".join([
        "Alex Morgan",
        "alex.morgan@example.com | +1 555-234-5678 | https://linkedin.com/in/alexmorgan",
        "Summary",
        "Software Engineer with 4 years of experience building scalable APIs.",
        "Experience",
        "- Architected and built Python FastAPI microservices serving 50,000+ users.",
        "- Improved query latency by 35% and delivered automated CI/CD pipelines.",
        "Education",
        "B.Tech in Computer Science",
        "Skills",
        "Python, FastAPI, PostgreSQL, Docker, TypeScript",
    ])
    docx_bytes = _make_docx_bytes(resume_text)

    resp = client.post(
        "/api/v1/ats/check",
        files={"file": ("resume.docx", docx_bytes, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")},
        data={"job_description": "Looking for a Python FastAPI engineer with Kubernetes and Redis experience."},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert 0 <= data["overall_score"] <= 100
    assert data["has_job_description"] is True
    assert "python" in data["matched_keywords"]
    assert "kubernetes" in data["missing_keywords"]
    assert len(data["category_scores"]) == 5
    for cat in data["category_scores"]:
        assert cat["explanation"]


def test_ats_check_rejects_invalid_extension():
    resp = client.post(
        "/api/v1/ats/check",
        files={"file": ("resume.txt", b"hello world", "text/plain")},
    )
    assert resp.status_code == 400


def test_project_experience_analyzer():
    resp = client.post(
        "/api/v1/ats/project-experience",
        json={
            "project_text": "Built a Python FastAPI service with PostgreSQL.",
            "experience_text": "Worked on backend APIs.",
            "job_description": "Python FastAPI engineer with Docker",
        },
    )
    assert resp.status_code == 200
    data = resp.json()
    assert "python" in data["technologies_found"]
    assert "worked on" in data["weak_verbs_found"]
    assert "docker" in data["jd_missing_keywords"]
    assert len(data["improved_samples"]) >= 1
