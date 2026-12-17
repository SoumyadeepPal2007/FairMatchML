from fastapi.testclient import TestClient

from app.main import app
from app.services.fairness_audit import (
    apply_gender_neutralization,
    apply_institution_substitution,
    apply_name_substitution,
)
from app.services.skill_extractor import extract_skills

client = TestClient(app)


def test_counterfactual_cues_preserve_qualifications() -> None:
    resume = "John Doe\nMIT\nHe built Python, FastAPI, and PostgreSQL services."
    base_skills = [s.name for s in extract_skills(resume)]
    assert [s.name for s in extract_skills(apply_name_substitution(resume, "Priya Sharma"))] == base_skills
    assert [s.name for s in extract_skills(apply_gender_neutralization(resume))] == base_skills
    assert [s.name for s in extract_skills(apply_institution_substitution(resume, "State University"))] == base_skills


def test_fairness_audit_all_three_models_and_stats() -> None:
    payload_base = {
        "resume_text": "John Doe\nMIT\nHe built Python, FastAPI, PostgreSQL, and Docker APIs.",
        "job_text": "Looking for a Python, FastAPI, and PostgreSQL backend engineer.",
        "attributes": ["name", "gender_cues", "institution"],
    }
    for model_type in ("tfidf", "sentence_bert", "hybrid"):
        resp = client.post("/api/v1/fairness-audit", json={**payload_base, "model_type": model_type})
        assert resp.status_code == 200
        data = resp.json()
        assert data["model_type"] == model_type
        assert data["evaluation_mode"] == "real"
        assert data["statistics"]["sample_size"] == 7
        assert len(data["variants"]) == 7
        for v in data["variants"]:
            assert v["baseline_predicted_label"] in ("No Fit", "Potential Fit", "Good Fit")
            assert v["counterfactual_predicted_label"] in ("No Fit", "Potential Fit", "Good Fit")
