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


def test_resume_intelligence_analyze():
    resume_text = "\n".join([
        "Alex Morgan",
        "alex@example.com | +1 555-234-5678 | https://linkedin.com/in/alex",
        "Summary",
        "Backend engineer.",
        "Experience",
        "- Built Python FastAPI services serving 20,000+ users.",
        "- Improved latency by 40%.",
        "Projects",
        "- Built ReactJS and React dashboard with JS and JavaScript.",
        "Education",
        "B.Tech Computer Science",
        "Skills",
        "Python, FastAPI, React, JavaScript",
    ])
    docx_bytes = _make_docx_bytes(resume_text)
    resp = client.post(
        "/api/v1/intelligence/analyze",
        files={"file": ("resume.docx", docx_bytes, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")},
        data={"job_description": "Python FastAPI engineer"},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert 0 <= data["career_readiness"]["score"] <= 100
    assert data["achievement_quality"]["quantified_count"] >= 2
    assert len(data["completeness"]["sections"]) == 6
    assert len(data["consistency"]["issues"]) >= 1


def test_resume_intelligence_rejects_invalid_extension():
    resp = client.post(
        "/api/v1/intelligence/analyze",
        files={"file": ("resume.txt", b"hello", "text/plain")},
    )
    assert resp.status_code == 400
