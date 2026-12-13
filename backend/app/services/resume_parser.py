import re

from app.services.text_extractor import normalize_text

SECTION_PATTERNS: dict[str, tuple[str, ...]] = {
    "summary": (
        "summary",
        "professional summary",
        "profile",
        "objective",
        "about me",
    ),
    "skills": (
        "skills",
        "technical skills",
        "core competencies",
        "technologies",
        "tech stack",
    ),
    "experience": (
        "experience",
        "work experience",
        "professional experience",
        "employment history",
        "career history",
    ),
    "education": (
        "education",
        "academic background",
        "qualifications",
    ),
    "projects": (
        "projects",
        "personal projects",
        "key projects",
    ),
    "certifications": (
        "certifications",
        "certificates",
        "licenses",
        "licenses & certifications",
    ),
}


def _match_section_header(line: str) -> str | None:
    """Return canonical section name if a line looks like a section header."""
    cleaned = re.sub(r"[:\-–—•*#]+$", "", line.strip()).strip().lower()
    if not cleaned or len(cleaned) > 45:
        return None
    for section, aliases in SECTION_PATTERNS.items():
        if cleaned in aliases:
            return section
    return None


def detect_resume_sections(cleaned_text: str) -> dict[str, str]:
    """Identify common resume sections using rule-based header matching."""
    sections: dict[str, list[str]] = {}
    current_section: str | None = None

    for line in cleaned_text.split("\n"):
        matched = _match_section_header(line)
        if matched:
            current_section = matched
            sections.setdefault(current_section, [])
            continue
        if current_section and line.strip():
            sections[current_section].append(line.strip())

    return {
        name: "\n".join(lines).strip()
        for name, lines in sections.items()
        if lines
    }


def parse_resume_text(raw_text: str) -> tuple[str, dict[str, str]]:
    """Normalize extracted resume text and detect structured sections."""
    cleaned_text = normalize_text(raw_text)
    sections = detect_resume_sections(cleaned_text)
    return cleaned_text, sections
