import re
from pathlib import Path

from docx import Document
from pypdf import PdfReader


def sanitize_filename(filename: str | None) -> str:
    """Return a safe basename for an uploaded file."""
    if not filename:
        return "uploaded_file"
    base = Path(filename).name
    sanitized = re.sub(r"[^A-Za-z0-9._-]", "_", base).strip("._")
    return sanitized or "uploaded_file"


def normalize_text(text: str) -> str:
    """Normalize whitespace and line breaks without dropping meaningful content."""
    normalized = text.replace("\r\n", "\n").replace("\r", "\n")
    lines = [re.sub(r"[ \t]+", " ", line).strip() for line in normalized.split("\n")]
    joined = "\n".join(lines)
    joined = re.sub(r"\n{3,}", "\n\n", joined)
    return joined.strip()


def extract_text_from_pdf(file_path: Path) -> str:
    """Extract raw text from a PDF file."""
    try:
        reader = PdfReader(str(file_path))
        pages_text: list[str] = []
        for page in reader.pages:
            page_text = page.extract_text() or ""
            if page_text.strip():
                pages_text.append(page_text)
        return "\n\n".join(pages_text)
    except Exception as exc:
        raise ValueError(f"Failed to parse PDF file: {exc}") from exc


def extract_text_from_docx(file_path: Path) -> str:
    """Extract raw text from a DOCX file, including paragraphs and tables."""
    try:
        doc = Document(str(file_path))
        parts: list[str] = [
            para.text for para in doc.paragraphs if para.text and para.text.strip()
        ]
        for table in doc.tables:
            for row in table.rows:
                row_text = " | ".join(
                    cell.text.strip() for cell in row.cells if cell.text.strip()
                )
                if row_text:
                    parts.append(row_text)
        return "\n".join(parts)
    except Exception as exc:
        raise ValueError(f"Failed to parse DOCX file: {exc}") from exc
