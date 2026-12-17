from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def _create_match() -> dict:
    response = client.post(
        "/api/v1/match",
        json={
            "resume_text": "Skills\nPython, FastAPI, PostgreSQL\nExperience\nBuilt REST APIs.",
            "job_text": "Required: Python, FastAPI, Docker, Kubernetes",
            "preferred_job_text": "Preferred: AWS, PostgreSQL",
        },
    )
    assert response.status_code == 200
    return response.json()


def test_explain_endpoint_score_breakdown_and_consistency() -> None:
    match_data = _create_match()
    analysis_id = match_data["analysis_id"]
    assert analysis_id

    response = client.get(f"/api/v1/explain/{analysis_id}")
    assert response.status_code == 200
    data = response.json()

    breakdown = data["breakdown"]
    assert breakdown["overall_score"] == match_data["overall_score"]
    # Contributions should sum to overall_score within rounding tolerance
    assert abs(
        (breakdown["text_similarity_contribution"] + breakdown["skill_coverage_contribution"])
        - breakdown["overall_score"]
    ) <= 0.05
    assert len(data["evidence"]) >= 2
    assert any(item["section"] == "skills" for item in data["evidence"])


def test_skill_gaps_endpoint_priorities_and_recommendations() -> None:
    match_data = _create_match()
    analysis_id = match_data["analysis_id"]

    response = client.get(f"/api/v1/skill-gaps/{analysis_id}")
    assert response.status_code == 200
    data = response.json()

    assert "Python" in data["strengths"]
    req_skills = {item["skill"]: item["priority"] for item in data["missing_required"]}
    pref_skills = {item["skill"]: item["priority"] for item in data["missing_preferred"]}

    assert req_skills["Docker"] == "high"
    assert req_skills["Kubernetes"] == "medium"
    assert pref_skills["AWS"] == "low"
    assert len(data["recommendations"]) == 3
    assert "guidance" in data["guidance_note"].lower()


def test_explain_and_skill_gaps_not_found() -> None:
    assert client.get("/api/v1/explain/nonexistent-id").status_code == 404
    assert client.get("/api/v1/skill-gaps/nonexistent-id").status_code == 404


def test_skill_gap_preserves_required_preferred_and_professional_skills() -> None:
    match_response = client.post(
        "/api/v1/match",
        json={
            "resume_text": (
                "Software Developer with Python, SQL, Git, Docker, and strong "
                "written communication skills."
            ),
            "job_text": (
                "Required Skills:\n"
                "Python, SQL, Git, React, and communication skills.\n\n"
                "Preferred Qualifications:\n"
                "Docker, AWS, GCP, and Agile."
            ),
            "preferred_job_text": "",
        },
    )
    assert match_response.status_code == 200
    match_data = match_response.json()
    analysis_id = match_data["analysis_id"]

    assert {"Python", "SQL", "Git", "Communication", "Docker"}.issubset(
        set(match_data["matched_skills"])
    )
    assert "React" in match_data["missing_required_skills"]
    assert {"AWS", "GCP", "Agile"}.issubset(set(match_data["missing_preferred_skills"]))

    gap_response = client.get(f"/api/v1/skill-gaps/{analysis_id}")
    assert gap_response.status_code == 200
    gap_data = gap_response.json()

    missing_req = {item["skill"] for item in gap_data["missing_required"]}
    missing_pref = {item["skill"] for item in gap_data["missing_preferred"]}
    rec_skills = {item["skill"] for item in gap_data["recommendations"]}

    assert "React" in missing_req
    assert {"AWS", "GCP", "Agile"}.issubset(missing_pref)
    assert {"React", "AWS", "GCP", "Agile"}.issubset(rec_skills)
