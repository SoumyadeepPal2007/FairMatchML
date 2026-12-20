from fastapi.testclient import TestClient

from app.main import app
from app.services.auth_service import auth_store

client = TestClient(app)


def test_profile_and_preferences_persistence_and_isolation() -> None:
    auth_store.clear()

    # Unauthenticated requests rejected
    assert client.get("/api/v1/profile").status_code == 401
    assert client.put("/api/v1/profile", json={"headline": "Dev"}).status_code == 401
    assert client.get("/api/v1/preferences").status_code == 401
    assert client.put("/api/v1/preferences", json={"theme": "dark"}).status_code == 401

    # Register User A and User B
    u1 = client.post(
        "/api/v1/auth/signup",
        json={"name": "Alice", "email": "alice_p@example.com", "password": "Password1"},
    )
    u2 = client.post(
        "/api/v1/auth/signup",
        json={"name": "Bob", "email": "bob_p@example.com", "password": "Password2"},
    )
    assert u1.status_code == 201 and u2.status_code == 201
    h1 = {"Authorization": f"Bearer {u1.json()['access_token']}"}
    h2 = {"Authorization": f"Bearer {u2.json()['access_token']}"}

    # Update User A profile with all fields
    put_prof = client.put(
        "/api/v1/profile",
        headers=h1,
        json={
            "full_name": "Alice Smith",
            "email": "spoofed@example.com",
            "headline": "ML Engineer",
            "location": "Bengaluru",
            "about": "Building FairMatchML.",
            "current_role": "Software Engineer",
            "target_role": "Senior ML Engineer",
            "skills": ["Python", "PyTorch"],
            "open_to_work": True,
            "website_url": "https://alice.dev",
            "linkedin_url": "https://linkedin.com/in/alice",
        },
    )
    assert put_prof.status_code == 200
    pdata = put_prof.json()
    assert pdata["email"] == "alice_p@example.com"  # Auth email preserved
    assert pdata["full_name"] == "Alice Smith"
    assert pdata["skills"] == ["Python", "PyTorch"]
    assert pdata["open_to_work"] is True

    # User B's profile is isolated
    get_b = client.get("/api/v1/profile", headers=h2)
    assert get_b.status_code == 200
    assert get_b.json()["email"] == "bob_p@example.com"
    assert get_b.json()["headline"] == ""

    # Preferences: invalid theme rejected, valid theme persisted & isolated
    assert client.put("/api/v1/preferences", headers=h1, json={"theme": "solarized"}).status_code == 422
    assert client.put("/api/v1/preferences", headers=h1, json={"theme": "dark"}).status_code == 200
    assert client.get("/api/v1/preferences", headers=h1).json()["theme"] == "dark"
    assert client.get("/api/v1/preferences", headers=h2).json()["theme"] == "light"
