from fastapi.testclient import TestClient

from app.main import app
from app.services.fairness_audit import (
    apply_gender_neutralization,
    apply_institution_substitution,
    apply_name_substitution,
    compute_statistical_summary,
)
from app.services.model_evaluator import (
    compute_ndcg_at_5,
    compute_skill_extraction_metrics,
    compute_spearman,
)

client = TestClient(app)


def test_counterfactual_transformations_preserve_skills() -> None:
    resume = "Jane Doe\nMIT\nShe built Python and FastAPI services."
    name_mod = apply_name_substitution(resume, "Alex Taylor")
    assert name_mod.startswith("Alex Taylor\n")
    assert "Python and FastAPI" in name_mod

    gender_mod = apply_gender_neutralization(resume)
    assert "they built" in gender_mod.lower()
    assert "Python and FastAPI" in gender_mod

    inst_mod = apply_institution_substitution(resume, "State University")
    assert "State University" in inst_mod
    assert "Python and FastAPI" in inst_mod


def test_statistical_summary_edge_cases() -> None:
    empty_stats = compute_statistical_summary([])
    assert empty_stats.sample_size == 0
    assert empty_stats.p_value is None

    single_stats = compute_statistical_summary([1.5])
    assert single_stats.sample_size == 1
    assert single_stats.ci_95_low is None

    multi_stats = compute_statistical_summary([0.0, 0.0, 0.0])
    assert multi_stats.sample_size == 3
    assert multi_stats.p_value == 1.0


def test_model_evaluation_metrics() -> None:
    skill_metrics = compute_skill_extraction_metrics()
    assert skill_metrics.precision == 1.0
    assert skill_metrics.recall == 1.0
    assert skill_metrics.f1 == 1.0

    ndcg = compute_ndcg_at_5([0.9, 0.7, 0.5, 0.2, 0.1], [1.0, 0.8, 0.6, 0.2, 0.0])
    assert ndcg == 1.0
    corr = compute_spearman([0.9, 0.7, 0.5], [1.0, 0.8, 0.6])
    assert corr == 1.0


def test_fairness_audit_api_success_and_validation() -> None:
    response = client.post(
        "/api/v1/fairness-audit",
        json={
            "resume_text": "Jane Doe\nMIT\nShe is skilled in Python, FastAPI, Docker.",
            "job_text": "Required: Python, FastAPI, Docker",
            "attributes": ["name", "gender_cues", "institution"],
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert 0.0 <= data["baseline_score"] <= 100.0
    assert len(data["variants"]) == 7  # 3 names + 1 gender + 3 institutions
    assert data["statistics"]["sample_size"] == 7
    assert len(data["limitations"]) >= 1

    bad_response = client.post(
        "/api/v1/fairness-audit",
        json={"resume_text": "   ", "job_text": "Python"},
    )
    assert bad_response.status_code == 422


def test_models_info_and_metrics_endpoints() -> None:
    info_resp = client.get("/api/v1/models")
    assert info_resp.status_code == 200
    info = info_resp.json()
    assert len(info["models"]) >= 3

    metrics_resp = client.get("/api/v1/models/metrics")
    assert metrics_resp.status_code == 200
    metrics = metrics_resp.json()
    assert metrics["skill_extraction"]["f1"] == 1.0
    assert len(metrics["matching_methods"]) == 3
