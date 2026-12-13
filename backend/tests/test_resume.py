import io

from docx import Document
from fastapi.testclient import TestClient
from pypdf import PdfWriter

from app.main import app

client = TestClient(app)

DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
PDF_MIME = "application/pdf"


def _build_docx_bytes(lines: list[str]) -> bytes:
    doc = Document()
    for line in lines:
        doc.add_paragraph(line)
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def _build_pdf_bytes_with_text(text: str) -> bytes:
    """Create a minimal valid single-page PDF containing the given ASCII text."""
    escaped = text.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")
    stream = f"BT /F1 12 Tf 72 720 Td ({escaped}) Tj ET".encode("latin-1")
    objects = [
        b"1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
        b"2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
        (
            b"3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            b"/Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n"
        ),
        (
            f"4 0 obj << /Length {len(stream)} >> stream\n".encode("latin-1")
            + stream
            + b"\nendstream endobj\n"
        ),
        b"5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
    ]
    header = b"%PDF-1.4\n"
    offsets = []
    body = bytearray()
    for obj in objects:
        offsets.append(len(header) + len(body))
        body.extend(obj)
    xref_pos = len(header) + len(body)
    xref = [f"xref\n0 {len(objects) + 1}\n0000000000 65535 f \n".encode("latin-1")]
    for off in offsets:
        xref.append(f"{off:010d} 00000 n \n".encode("latin-1"))
    trailer = (
        f"trailer << /Size {len(objects) + 1} /Root 1 0 R >>\n"
        f"startxref\n{xref_pos}\n%%EOF\n"
    ).encode("latin-1")
    return header + bytes(body) + b"".join(xref) + trailer


def test_parse_valid_docx_resume() -> None:
    content = _build_docx_bytes(
        [
            "Jane Doe",
            "Skills",
            "Python, FastAPI, SQL",
            "Experience",
            "Backend Engineer at Acme Corp",
            "Education",
            "B.S. Computer Science",
        ]
    )
    response = client.post(
        "/api/v1/resume/parse",
        files={"file": ("../jane_resume.docx", content, DOCX_MIME)},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["filename"] == "jane_resume.docx"
    assert data["content_type"] == DOCX_MIME
    assert data["character_count"] > 0
    assert "Python, FastAPI, SQL" in data["cleaned_text"]
    assert "skills" in data["sections"]
    assert "experience" in data["sections"]
    assert "education" in data["sections"]


def test_parse_valid_pdf_resume() -> None:
    content = _build_pdf_bytes_with_text("Skills: Python, FastAPI")
    response = client.post(
        "/api/v1/resume/parse",
        files={"file": ("resume.pdf", content, PDF_MIME)},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["filename"] == "resume.pdf"
    assert "Python" in data["cleaned_text"]


def test_reject_unsupported_extension() -> None:
    response = client.post(
        "/api/v1/resume/parse",
        files={"file": ("resume.txt", b"hello", "text/plain")},
    )
    assert response.status_code == 400


def test_reject_unsupported_mime_type() -> None:
    response = client.post(
        "/api/v1/resume/parse",
        files={"file": ("resume.pdf", b"%PDF-1.4", "text/plain")},
    )
    assert response.status_code == 415


def test_reject_empty_file() -> None:
    response = client.post(
        "/api/v1/resume/parse",
        files={"file": ("empty.pdf", b"", PDF_MIME)},
    )
    assert response.status_code == 400


def test_reject_corrupted_pdf() -> None:
    response = client.post(
        "/api/v1/resume/parse",
        files={"file": ("broken.pdf", b"not-a-real-pdf", PDF_MIME)},
    )
    assert response.status_code == 422


def test_reject_empty_text_pdf() -> None:
    writer = PdfWriter()
    writer.add_blank_page(width=200, height=200)
    buf = io.BytesIO()
    writer.write(buf)
    response = client.post(
        "/api/v1/resume/parse",
        files={"file": ("blank.pdf", buf.getvalue(), PDF_MIME)},
    )
    assert response.status_code == 422
