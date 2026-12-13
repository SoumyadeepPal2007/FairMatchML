from fastapi.testclient import TestClient

from app.main import app
from app.services.matcher import compute_tfidf_similarity, match_resume_to_job
from app.services.skill_extractor import extract_skills

client = TestClient(app)


def test_skill_extraction_and_synonym_normalization() -> None:
    text = "Experienced in JS, ML, k8s, postgres, and Python."
    skills = extract_skills(text)
    names = [s.name for s in skills]
    assert "JavaScript" in names
    assert "Machine Learning" in names
    assert "Kubernetes" in names
    assert "PostgreSQL" in names
    assert "Python" in names


def test_duplicate_skill_removal() -> None:
    text = "Python, python, py, JavaScript, JS, js"
    skills = extract_skills(text)
    names = [s.name for s in skills]
    assert names.count("Python") == 1
    assert names.count("JavaScript") == 1


def test_tfidf_similarity_and_empty_inputs() -> None:
    assert compute_tfidf_similarity("", "Python FastAPI") == 0.0
    assert compute_tfidf_similarity("Python FastAPI", "   ") == 0.0
    sim = compute_tfidf_similarity(
        "Python FastAPI backend developer",
        "Looking for Python FastAPI backend engineer",
    )
    assert 0.0 < sim <= 1.0


def test_skill_coverage_and_hybrid_score_boundaries() -> None:
    result = match_resume_to_job(
        resume_text="Python, FastAPI, PostgreSQL, Docker",
        job_text="Required: Python, FastAPI, Kubernetes",
        preferred_job_text="Preferred: Docker, AWS",
    )
    assert 0.0 <= result.overall_score <= 100.0
    assert result.required_skill_coverage == round(2 / 3, 4)
    assert result.preferred_skill_coverage == 0.5
    assert "Python" in result.matched_skills
    assert "Kubernetes" in result.missing_required_skills
    assert "AWS" in result.missing_preferred_skills
    assert result.semantic_model_used is False
    assert result.semantic_similarity is None


def test_match_api_success() -> None:
    response = client.post(
        "/api/v1/match",
        json={
            "resume_text": "Backend Engineer skilled in Python, FastAPI, and PostgreSQL.",
            "job_text": "We need a Python and FastAPI developer with Docker experience.",
            "preferred_job_text": "PostgreSQL is a plus.",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert 0.0 <= data["overall_score"] <= 100.0
    assert "Python" in data["matched_skills"]
    assert "Docker" in data["missing_required_skills"]
    assert data["semantic_model_used"] is False


def test_match_api_rejects_empty_inputs() -> None:
    response = client.post(
        "/api/v1/match",
        json={"resume_text": "   ", "job_text": "Python"},
    )
    assert response.status_code == 422
