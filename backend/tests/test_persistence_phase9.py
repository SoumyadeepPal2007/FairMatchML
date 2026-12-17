from fastapi.testclient import TestClient

from app.main import app
from app.services.analysis_store import InMemoryAnalysisStore
from app.services.auth_service import InMemoryAuthStore, auth_store

client = TestClient(app)


def test_user_and_token_revocation_persist_across_store_restarts(tmp_path) -> None:
    db_file = str(tmp_path / "test_auth.db")
    store1 = InMemoryAuthStore(db_path=db_file)
    user = store1.create_user("Alice", "alice@example.com", "SecurePass1")
    assert user.password_hash != "SecurePass1"
    assert user.password_hash.startswith("$2b$")
    store1.revoke_token("jti-123")

    # Simulate backend restart with a fresh store instance pointing to the same SQLite DB
    store2 = InMemoryAuthStore(db_path=db_file)
    authed = store2.authenticate_user("alice@example.com", "SecurePass1")
    assert authed is not None
    assert authed.user_id == user.user_id
    assert store2.authenticate_user("alice@example.com", "WrongPass1") is None
    assert store2.is_revoked("jti-123") is True


def test_analysis_persistence_and_user_ownership_isolation() -> None:
    auth_store.clear()

    # Register User A
    signup_a = client.post(
        "/api/v1/auth/signup",
        json={"name": "User A", "email": "usera@example.com", "password": "Password1"},
    )
    assert signup_a.status_code == 201
    token_a = signup_a.json()["access_token"]

    # Register User B
    signup_b = client.post(
        "/api/v1/auth/signup",
        json={"name": "User B", "email": "userb@example.com", "password": "Password2"},
    )
    assert signup_b.status_code == 201
    token_b = signup_b.json()["access_token"]

    # User A creates an analysis
    match_res = client.post(
        "/api/v1/match",
        headers={"Authorization": f"Bearer {token_a}"},
        json={
            "resume_text": "Python and FastAPI developer.",
            "job_text": "Looking for Python, FastAPI, and React.",
        },
    )
    assert match_res.status_code == 200
    analysis_id = match_res.json()["analysis_id"]

    # Simulate backend restart for analysis store
    restarted_store = InMemoryAnalysisStore()
    assert restarted_store.get(analysis_id) is not None

    # Owner (User A) can access explain & skill-gaps
    assert (
        client.get(
            f"/api/v1/explain/{analysis_id}",
            headers={"Authorization": f"Bearer {token_a}"},
        ).status_code
        == 200
    )
    assert (
        client.get(
            f"/api/v1/skill-gaps/{analysis_id}",
            headers={"Authorization": f"Bearer {token_a}"},
        ).status_code
        == 200
    )

    # User B and unauthenticated requests are rejected with 403
    assert (
        client.get(
            f"/api/v1/explain/{analysis_id}",
            headers={"Authorization": f"Bearer {token_b}"},
        ).status_code
        == 403
    )
    assert (
        client.get(
            f"/api/v1/skill-gaps/{analysis_id}",
            headers={"Authorization": f"Bearer {token_b}"},
        ).status_code
        == 403
    )
    assert client.get(f"/api/v1/skill-gaps/{analysis_id}").status_code == 403
