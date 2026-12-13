import pytest
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.main import app
from app.services.auth_service import auth_store, create_access_token

client = TestClient(app)


@pytest.fixture(autouse=True)
def clear_auth_store() -> None:
    auth_store.clear()


def test_signup_login_and_me_flow() -> None:
    signup_resp = client.post(
        "/api/v1/auth/signup",
        json={
            "name": "Alice Smith",
            "email": "alice@example.com",
            "password": "Password123",
        },
    )
    assert signup_resp.status_code == 201
    signup_data = signup_resp.json()
    assert "access_token" in signup_data
    assert signup_data["user"]["email"] == "alice@example.com"
    assert "password" not in signup_data["user"]

    login_resp = client.post(
        "/api/v1/auth/login",
        json={"email": "alice@example.com", "password": "Password123"},
    )
    assert login_resp.status_code == 200
    token = login_resp.json()["access_token"]

    me_resp = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_resp.status_code == 200
    assert me_resp.json()["role"] == "authenticated"
    assert me_resp.json()["is_demo"] is False


def test_duplicate_signup_and_validation_errors() -> None:
    client.post(
        "/api/v1/auth/signup",
        json={"name": "Bob", "email": "bob@example.com", "password": "Password123"},
    )
    dup_resp = client.post(
        "/api/v1/auth/signup",
        json={"name": "Bob", "email": "bob@example.com", "password": "Password123"},
    )
    assert dup_resp.status_code == 409

    bad_email = client.post(
        "/api/v1/auth/signup",
        json={"name": "Bob", "email": "not-an-email", "password": "Password123"},
    )
    assert bad_email.status_code == 422

    weak_pw = client.post(
        "/api/v1/auth/signup",
        json={"name": "Bob", "email": "bob2@example.com", "password": "weak"},
    )
    assert weak_pw.status_code == 422


def test_invalid_login_and_logout_revocation() -> None:
    client.post(
        "/api/v1/auth/signup",
        json={"name": "Cara", "email": "cara@example.com", "password": "Password123"},
    )
    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": "cara@example.com", "password": "WrongPassword1"},
    )
    assert bad_login.status_code == 401

    good_login = client.post(
        "/api/v1/auth/login",
        json={"email": "cara@example.com", "password": "Password123"},
    )
    token = good_login.json()["access_token"]

    logout_resp = client.post(
        "/api/v1/auth/logout",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert logout_resp.status_code == 200

    # Revoked token must be rejected
    me_after = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_after.status_code == 401


def test_demo_login_access_and_restrictions() -> None:
    demo_resp = client.post(
        "/api/v1/auth/demo",
        json={"email": "explorer@example.com"},
    )
    assert demo_resp.status_code == 200
    demo_data = demo_resp.json()
    assert demo_data["user"]["role"] == "demo"
    assert demo_data["user"]["is_demo"] is True
    token = demo_data["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Demo endpoints succeed with is_demo: True
    for path in (
        "/api/v1/demo/dashboard",
        "/api/v1/demo/results",
        "/api/v1/demo/skill-gaps",
        "/api/v1/demo/fairness",
        "/api/v1/demo/models",
    ):
        resp = client.get(path, headers=headers)
        assert resp.status_code == 200
        assert resp.json()["is_demo"] is True

    # Real analysis endpoints reject demo tokens with HTTP 403
    assert (
        client.post(
            "/api/v1/match",
            json={"resume_text": "Python", "job_text": "Python"},
            headers=headers,
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/job/parse",
            json={"text": "Python developer"},
            headers=headers,
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/fairness-audit",
            json={"resume_text": "Python", "job_text": "Python"},
            headers=headers,
        ).status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/resume/parse",
            files={"file": ("resume.pdf", b"%PDF-1.4", "application/pdf")},
            headers=headers,
        ).status_code
        == 403
    )


def test_registered_user_access_and_expired_token() -> None:
    client.post(
        "/api/v1/auth/signup",
        json={"name": "Dan", "email": "dan@example.com", "password": "Password123"},
    )
    token = client.post(
        "/api/v1/auth/login",
        json={"email": "dan@example.com", "password": "Password123"},
    ).json()["access_token"]

    match_resp = client.post(
        "/api/v1/match",
        json={"resume_text": "Python FastAPI", "job_text": "Python FastAPI"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert match_resp.status_code == 200

    settings = get_settings()
    expired_token = create_access_token(
        user_id="usr-expired",
        email="exp@example.com",
        name="Expired",
        role="authenticated",
        secret_key=settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
        expire_minutes=-5,
    )
    assert (
        client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {expired_token}"},
        ).status_code
        == 401
    )
    assert (
        client.get(
            "/api/v1/auth/me",
            headers={"Authorization": "Bearer invalid.token.value"},
        ).status_code
        == 401
    )
