import subprocess
import sys
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.main import app
from app.services.matcher import match_resume_to_job


def _disabled_classifier_settings() -> Settings:
    return Settings(enable_ml_classifier=False)


def test_startup_does_not_import_torch() -> None:
    """Importing app.main must not eagerly import torch or transformers."""
    backend_dir = str(Path(__file__).resolve().parents[1])
    code = (
        "import sys; "
        f"sys.path.insert(0, {backend_dir!r}); "
        "import app.main; "
        "assert 'torch' not in sys.modules, 'torch imported at startup'; "
        "assert 'transformers' not in sys.modules, 'transformers imported at startup'"
    )
    proc = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, check=False)
    assert proc.returncode == 0, proc.stderr or proc.stdout


def test_auth_db_match_and_fairness_with_classifier_disabled() -> None:
    """Auth, DB operations, hybrid matching, and fairness audit work with classifier disabled."""
    app.dependency_overrides[get_settings] = _disabled_classifier_settings
    client = TestClient(app)
    try:
        signup = client.post(
            "/api/v1/auth/signup",
            json={
                "name": "Memory Test",
                "email": "mem_test_disabled@example.com",
                "password": "StrongPassword123!",
            },
        )
        assert signup.status_code in (201, 409)
        if signup.status_code == 201:
            token = signup.json()["access_token"]
        else:
            login = client.post(
                "/api/v1/auth/login",
                json={"email": "mem_test_disabled@example.com", "password": "StrongPassword123!"},
            )
            assert login.status_code == 200
            token = login.json()["access_token"]

        headers = {"Authorization": f"Bearer {token}"}
        assert client.get("/api/v1/auth/me", headers=headers).status_code == 200

        put_prof = client.put(
            "/api/v1/profile",
            headers=headers,
            json={"full_name": "Memory Test", "skills": ["Python", "SQL"]},
        )
        assert put_prof.status_code == 200
        assert client.get("/api/v1/profile", headers=headers).json()["skills"] == ["Python", "SQL"]

        match_res = client.post(
            "/api/v1/match",
            headers=headers,
            json={
                "resume_text": "Python FastAPI SQL Docker developer",
                "job_text": "Looking for Python SQL engineer with Kubernetes",
            },
        )
        assert match_res.status_code == 200
        body = match_res.json()
        assert body["overall_score"] > 0
        assert "Python" in body["matched_skills"]
        assert "Kubernetes" in body["missing_skills"]
        assert body["predicted_class"] is None
        assert body["classifier_skipped"] is True
        assert body["classifier_status"] == "skipped"

        hist = client.get(f"/api/v1/history/{body['analysis_id']}", headers=headers)
        assert hist.status_code == 200

        fair = client.post(
            "/api/v1/fairness-audit",
            headers=headers,
            json={
                "resume_text": "Python FastAPI SQL developer",
                "job_text": "Looking for Python SQL engineer",
                "attributes": ["name"],
                "model_type": "hybrid",
            },
        )
        assert fair.status_code == 200
        fair_body = fair.json()
        assert fair_body["classifier_skipped"] is True
        assert fair_body["warning"]
    finally:
        app.dependency_overrides.clear()


def test_classifier_enabled_preserves_ml_and_handles_errors() -> None:
    """Enabling classifier preserves ML inference and handles load errors gracefully."""
    res_ok = match_resume_to_job(
        resume_text="Python PyTorch machine learning engineer",
        job_text="Machine learning engineer with Python and PyTorch",
        enable_ml_classifier=True,
    )
    assert res_ok.classifier_used is True
    assert res_ok.classifier_skipped is False
    assert res_ok.predicted_class in (0, 1, 2)

    with patch("app.services.matcher.predict_match", side_effect=MemoryError("OOM")):
        res_err = match_resume_to_job(
            resume_text="Python engineer",
            job_text="Python engineer",
            enable_ml_classifier=True,
        )
    assert res_err.overall_score > 0
    assert res_err.predicted_class is None
    assert res_err.classifier_skipped is True
    assert "MemoryError" in res_err.classifier_status
