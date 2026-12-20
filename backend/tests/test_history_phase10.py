from fastapi.testclient import TestClient

from app.main import app
from app.services.auth_service import auth_store

client = TestClient(app)


def test_history_list_sort_delete_and_isolation() -> None:
    auth_store.clear()

    # Register User A and User B
    user_a = client.post(
        "/api/v1/auth/signup",
        json={"name": "Alice", "email": "alice_h@example.com", "password": "Password1"},
    )
    user_b = client.post(
        "/api/v1/auth/signup",
        json={"name": "Bob", "email": "bob_h@example.com", "password": "Password2"},
    )
    assert user_a.status_code == 201
    assert user_b.status_code == 201
    headers_a = {"Authorization": f"Bearer {user_a.json()['access_token']}"}
    headers_b = {"Authorization": f"Bearer {user_b.json()['access_token']}"}

    # User A creates two analyses
    r1 = client.post(
        "/api/v1/match",
        headers=headers_a,
        json={"resume_text": "Python developer", "job_text": "Python and SQL"},
    )
    r2 = client.post(
        "/api/v1/match",
        headers=headers_a,
        json={"resume_text": "React developer", "job_text": "React and TypeScript"},
    )
    assert r1.status_code == 200 and r2.status_code == 200
    id1 = r1.json()["analysis_id"]
    id2 = r2.json()["analysis_id"]

    # User A sees both analyses; newest vs oldest ordering reverses them
    hist_newest = client.get("/api/v1/history?sort=newest", headers=headers_a)
    hist_oldest = client.get("/api/v1/history?sort=oldest", headers=headers_a)
    assert hist_newest.status_code == 200
    assert hist_oldest.status_code == 200
    newest_ids = [item["analysis_id"] for item in hist_newest.json()["items"]]
    oldest_ids = [item["analysis_id"] for item in hist_oldest.json()["items"]]
    assert newest_ids == [id2, id1]
    assert oldest_ids == [id1, id2]

    # User B cannot see or delete User A's analyses
    hist_b = client.get("/api/v1/history", headers=headers_b)
    assert hist_b.status_code == 200
    assert hist_b.json()["total"] == 0
    assert client.delete(f"/api/v1/history/{id1}", headers=headers_b).status_code == 403

    # User A deletes id1; it is no longer accessible anywhere
    del_res = client.delete(f"/api/v1/history/{id1}", headers=headers_a)
    assert del_res.status_code == 200
    assert client.get(f"/api/v1/explain/{id1}", headers=headers_a).status_code == 404
    assert client.get(f"/api/v1/skill-gaps/{id1}", headers=headers_a).status_code == 404
    assert client.delete(f"/api/v1/history/{id1}", headers=headers_a).status_code == 404


def test_dashboard_metrics_and_single_history_item() -> None:
    auth_store.clear()

    user_a = client.post(
        "/api/v1/auth/signup",
        json={"name": "Alice", "email": "alice_d@example.com", "password": "Password1"},
    )
    user_b = client.post(
        "/api/v1/auth/signup",
        json={"name": "Bob", "email": "bob_d@example.com", "password": "Password2"},
    )
    headers_a = {"Authorization": f"Bearer {user_a.json()['access_token']}"}
    headers_b = {"Authorization": f"Bearer {user_b.json()['access_token']}"}

    # Empty dashboard
    empty_dash = client.get("/api/v1/dashboard", headers=headers_a)
    assert empty_dash.status_code == 200
    assert empty_dash.json() == {
        "total_analyses": 0,
        "average_match_score": 0.0,
        "skills_identified": 0,
        "open_skill_gaps": 0,
    }

    # Create analysis for User A
    r1 = client.post(
        "/api/v1/match",
        headers=headers_a,
        json={"resume_text": "Python and SQL developer", "job_text": "Python, SQL, and React"},
    )
    assert r1.status_code == 200
    aid = r1.json()["analysis_id"]

    # Dashboard reflects User A's analysis
    dash_a = client.get("/api/v1/dashboard", headers=headers_a)
    assert dash_a.status_code == 200
    d_data = dash_a.json()
    assert d_data["total_analyses"] == 1
    assert d_data["average_match_score"] == r1.json()["overall_score"]
    assert d_data["skills_identified"] >= 2
    assert d_data["open_skill_gaps"] >= 1

    # User B's dashboard remains empty and cannot access User A's single history item
    assert client.get("/api/v1/dashboard", headers=headers_b).json()["total_analyses"] == 0
    assert client.get(f"/api/v1/history/{aid}", headers=headers_a).status_code == 200
    assert client.get(f"/api/v1/history/{aid}", headers=headers_b).status_code == 403
