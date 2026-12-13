"""Tests for user registration, login, and JWT authentication."""

from fastapi.testclient import TestClient


def test_register_user_success(client: TestClient) -> None:
    """Registering a valid new user creates the account and returns a JWT token."""
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Alice Johnson",
            "email": "Alice@Example.com",
            "password": "StrongPassword123",
        },
    )

    assert response.status_code == 201
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["name"] == "Alice Johnson"
    assert data["user"]["email"] == "alice@example.com"
    assert data["user"]["role"] == "user"
    assert "password" not in data["user"]
    assert "password_hash" not in data["user"]


def test_register_duplicate_email_rejected(client: TestClient) -> None:
    """Registering with an email that already exists returns 409 Conflict."""
    payload = {
        "name": "Bob",
        "email": "bob@example.com",
        "password": "Password123",
    }
    first = client.post("/api/auth/register", json=payload)
    assert first.status_code == 201

    duplicate = client.post("/api/auth/register", json=payload)
    assert duplicate.status_code == 409
    assert "already" in duplicate.json()["detail"].lower()


def test_register_rejects_role_escalation(client: TestClient) -> None:
    """Public registration always assigns 'user' role even if 'admin' is passed."""
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Mallory",
            "email": "mallory@example.com",
            "password": "Password123",
            "role": "admin",
        },
    )

    assert response.status_code == 201
    assert response.json()["user"]["role"] == "user"


def test_register_invalid_payload_rejected(client: TestClient) -> None:
    """Invalid email or too-short password is rejected with 422."""
    bad_email = client.post(
        "/api/auth/register",
        json={"name": "Alice", "email": "not-an-email", "password": "Password123"},
    )
    assert bad_email.status_code == 422

    short_pw = client.post(
        "/api/auth/register",
        json={"name": "Alice", "email": "alice@example.com", "password": "123"},
    )
    assert short_pw.status_code == 422


def test_login_success(client: TestClient) -> None:
    """Registered user can log in and receive a valid bearer token."""
    client.post(
        "/api/auth/register",
        json={"name": "Charlie", "email": "charlie@example.com", "password": "Password123"},
    )

    response = client.post(
        "/api/auth/login",
        json={"email": "charlie@example.com", "password": "Password123"},
    )

    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["email"] == "charlie@example.com"


def test_login_invalid_credentials_rejected(client: TestClient) -> None:
    """Wrong password or unknown email returns 401 Unauthorized."""
    client.post(
        "/api/auth/register",
        json={"name": "Charlie", "email": "charlie@example.com", "password": "Password123"},
    )

    wrong_pw = client.post(
        "/api/auth/login",
        json={"email": "charlie@example.com", "password": "WrongPassword"},
    )
    assert wrong_pw.status_code == 401

    unknown_email = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "Password123"},
    )
    assert unknown_email.status_code == 401


def test_get_current_user_requires_valid_jwt(client: TestClient) -> None:
    """GET /api/auth/me succeeds with valid JWT and fails with missing/invalid token."""
    unauth = client.get("/api/auth/me")
    assert unauth.status_code == 401

    bad_token = client.get("/api/auth/me", headers={"Authorization": "Bearer invalid.jwt.token"})
    assert bad_token.status_code == 401

    reg = client.post(
        "/api/auth/register",
        json={"name": "Dana", "email": "dana@example.com", "password": "Password123"},
    )
    token = reg.json()["access_token"]

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "dana@example.com"
