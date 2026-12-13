"""Tests for health check, startup seeders, and edge-case error paths."""

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.seed import ensure_default_admin, ensure_sample_events


def test_health_endpoint(client: TestClient) -> None:
    """GET /health returns 200 ok."""
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_seeders_are_idempotent(db_session: Session) -> None:
    """Default admin and sample event seeders run once and stay idempotent."""
    admin1 = ensure_default_admin(db_session)
    admin2 = ensure_default_admin(db_session)
    assert admin1.id == admin2.id
    assert admin1.role == "admin"

    first_batch = ensure_sample_events(db_session)
    assert len(first_batch) == 4
    second_batch = ensure_sample_events(db_session)
    assert second_batch == []


def test_missing_booking_and_event_return_404(
    client: TestClient,
    user_headers: dict[str, str],
) -> None:
    """Booking or cancelling non-existent resources returns 404."""
    assert (
        client.post("/api/events/99999/book", json={"tickets": 1}, headers=user_headers).status_code
        == 404
    )
    assert client.post("/api/bookings/99999/cancel", headers=user_headers).status_code == 404
