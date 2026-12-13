"""Tests for ticket booking, seat addition, booking history, and cancellation rules."""

from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.event import Event


def _create_event(
    client: TestClient,
    admin_headers: dict[str, str],
    *,
    code: str = "BOOK-101",
    days_offset: int = 10,
    price: float = 50.0,
    seats: int = 10,
) -> dict:
    dt = (datetime.now(timezone.utc) + timedelta(days=days_offset)).isoformat()
    res = client.post(
        "/api/events",
        json={
            "event_code": code,
            "name": f"Event {code}",
            "venue": "Main Hall",
            "category": "concert",
            "date_time": dt,
            "ticket_price": price,
            "seats_available": seats,
        },
        headers=admin_headers,
    )
    assert res.status_code == 201
    return res.json()


def test_booking_endpoints_require_authentication(client: TestClient) -> None:
    """All booking endpoints reject unauthenticated callers with 401."""
    assert client.post("/api/events/1/book", json={"tickets": 1}).status_code == 401
    assert client.post("/api/events/1/add-seats", json={"seats": 10}).status_code == 401
    assert client.get("/api/bookings/me").status_code == 401
    assert client.post("/api/bookings/1/cancel").status_code == 401


def test_book_tickets_success_decreases_seats_and_stores_snapshot(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    """Booking tickets decreases available seats and stores price snapshot and status."""
    event = _create_event(client, admin_headers, code="BK-OK", price=42.5, seats=12)

    book_res = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 3},
        headers=user_headers,
    )
    assert book_res.status_code == 201
    booking = book_res.json()
    assert booking["event_id"] == event["id"]
    assert booking["tickets"] == 3
    assert booking["total_price"] == 127.5
    assert booking["status"] == "confirmed"
    assert "booked_at" in booking

    # Verify seats decreased
    events = client.get("/api/events", headers=user_headers).json()
    assert events[0]["seats_available"] == 9

    # Updating ticket price later must NOT change historical booking total_price
    client.put(
        f"/api/events/{event['id']}",
        json={"ticket_price": 100.0},
        headers=admin_headers,
    )
    my_bookings = client.get("/api/bookings/me", headers=user_headers).json()
    assert len(my_bookings) == 1
    assert my_bookings[0]["total_price"] == 127.5
    assert my_bookings[0]["event"]["event_code"] == "BK-OK"


def test_book_tickets_rejects_invalid_ticket_counts_without_changing_seats(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    """Zero, negative, fractional, boolean, and over-capacity ticket requests are rejected."""
    event = _create_event(client, admin_headers, code="BK-VAL", seats=5)

    for invalid_payload in [
        {"tickets": 0},
        {"tickets": -2},
        {"tickets": 2.5},
        {"tickets": True},
    ]:
        res = client.post(
            f"/api/events/{event['id']}/book",
            json=invalid_payload,
            headers=user_headers,
        )
        assert res.status_code in (400, 422)

    too_many = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 6},
        headers=user_headers,
    )
    assert too_many.status_code == 400
    assert "seats" in too_many.json()["detail"].lower()

    # Seats remain untouched
    events = client.get("/api/events", headers=user_headers).json()
    assert events[0]["seats_available"] == 5


def test_book_past_event_rejected(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    """Attempting to book an event whose date and time have passed returns 400."""
    past_event = _create_event(client, admin_headers, code="BK-PAST", days_offset=-2, seats=20)

    res = client.post(
        f"/api/events/{past_event['id']}/book",
        json={"tickets": 2},
        headers=user_headers,
    )
    assert res.status_code == 400
    assert "past" in res.json()["detail"].lower()


def test_add_seats_admin_only(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    """Only admin users can add seats; standard users receive 403; invalid counts rejected."""
    event = _create_event(client, admin_headers, code="BK-SEATS", seats=10)

    forbidden = client.post(
        f"/api/events/{event['id']}/add-seats",
        json={"seats": 25},
        headers=user_headers,
    )
    assert forbidden.status_code == 403

    invalid = client.post(
        f"/api/events/{event['id']}/add-seats",
        json={"seats": 0},
        headers=admin_headers,
    )
    assert invalid.status_code == 422

    added = client.post(
        f"/api/events/{event['id']}/add-seats",
        json={"seats": 50},
        headers=admin_headers,
    )
    assert added.status_code == 200
    assert added.json()["seats_available"] == 60


def test_cancel_booking_ownership_and_double_cancel_rules(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
    second_user_headers: dict[str, str],
) -> None:
    """Only booking owner can cancel; seats are restored; double cancellation is rejected."""
    event = _create_event(client, admin_headers, code="BK-CXL", seats=10)
    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 4},
        headers=user_headers,
    ).json()

    # Another user (and even admin) cannot cancel someone else's booking
    other_user_cancel = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=second_user_headers,
    )
    assert other_user_cancel.status_code == 403

    admin_cancel = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=admin_headers,
    )
    assert admin_cancel.status_code == 403

    # Owner cancels successfully
    cancelled = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=user_headers,
    )
    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "cancelled"

    # Seats restored from 6 back to 10
    events = client.get("/api/events", headers=user_headers).json()
    assert events[0]["seats_available"] == 10

    # Cannot cancel twice
    second_cancel = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=user_headers,
    )
    assert second_cancel.status_code == 400
    assert "already cancelled" in second_cancel.json()["detail"].lower()


def test_cancel_booking_after_event_started_rejected(
    client: TestClient,
    db_session: Session,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    """A booking cannot be cancelled once the event start time has passed."""
    event = _create_event(client, admin_headers, code="BK-STARTED", seats=10)
    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 2},
        headers=user_headers,
    ).json()

    # Simulate time advancing past event start
    db_event = db_session.get(Event, event["id"])
    assert db_event is not None
    db_event.date_time = (datetime.now(timezone.utc) - timedelta(hours=1)).replace(tzinfo=None)
    db_session.commit()

    res = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=user_headers,
    )
    assert res.status_code == 400
    assert "started" in res.json()["detail"].lower()
