"""Tests for event CRUD operations, authorization, business rules, and search."""

from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient


def _future_iso(days: int = 10) -> str:
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()


def _past_iso(days: int = 5) -> str:
    return (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()


def test_events_require_authentication(client: TestClient) -> None:
    """All event endpoints reject unauthenticated requests with 401."""
    assert client.get("/api/events").status_code == 401
    assert client.get("/api/events/search?name=rock").status_code == 401
    assert client.post("/api/events", json={}).status_code == 401
    assert client.put("/api/events/1", json={}).status_code == 401
    assert client.delete("/api/events/1").status_code == 401


def test_create_event_admin_only(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    """Only admin users can create events; standard users receive 403."""
    payload = {
        "event_code": "CON-2026-01",
        "name": "Midnight Symphony",
        "venue": "Grand Concert Hall",
        "category": "concert",
        "date_time": _future_iso(14),
        "ticket_price": 75.50,
        "seats_available": 200,
    }

    forbidden = client.post("/api/events", json=payload, headers=user_headers)
    assert forbidden.status_code == 403

    created = client.post("/api/events", json=payload, headers=admin_headers)
    assert created.status_code == 201
    data = created.json()
    assert data["id"] is not None
    assert data["event_code"] == "CON-2026-01"
    assert data["name"] == "Midnight Symphony"
    assert data["venue"] == "Grand Concert Hall"
    assert data["category"] == "concert"
    assert data["ticket_price"] == 75.50
    assert data["seats_available"] == 200


def test_create_event_rejects_duplicate_event_code(
    client: TestClient,
    admin_headers: dict[str, str],
) -> None:
    """Creating an event with an already used event_code fails with 409."""
    payload = {
        "event_code": "CONF-100",
        "name": "AI Summit",
        "venue": "Tech Arena",
        "category": "conference",
        "date_time": _future_iso(20),
        "ticket_price": 199.0,
        "seats_available": 500,
    }
    first = client.post("/api/events", json=payload, headers=admin_headers)
    assert first.status_code == 201

    duplicate = client.post(
        "/api/events",
        json={**payload, "event_code": "conf-100", "name": "Another Summit"},
        headers=admin_headers,
    )
    assert duplicate.status_code == 409
    assert "event code" in duplicate.json()["detail"].lower()


def test_list_upcoming_events_excludes_past_events(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    """GET /api/events returns only upcoming events sorted chronologically."""
    client.post(
        "/api/events",
        json={
            "event_code": "PAST-01",
            "name": "Yesterday Gala",
            "venue": "Old Hall",
            "category": "theatre",
            "date_time": _past_iso(2),
            "ticket_price": 50.0,
            "seats_available": 40,
        },
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json={
            "event_code": "FUT-02",
            "name": "Later Show",
            "venue": "City Arena",
            "category": "concert",
            "date_time": _future_iso(15),
            "ticket_price": 60.0,
            "seats_available": 100,
        },
        headers=admin_headers,
    )
    client.post(
        "/api/events",
        json={
            "event_code": "FUT-01",
            "name": "Sooner Match",
            "venue": "National Stadium",
            "category": "sports",
            "date_time": _future_iso(3),
            "ticket_price": 45.0,
            "seats_available": 300,
        },
        headers=admin_headers,
    )

    response = client.get("/api/events", headers=user_headers)
    assert response.status_code == 200
    events = response.json()
    assert [e["event_code"] for e in events] == ["FUT-01", "FUT-02"]


def test_search_events_by_filters(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    """GET /api/events/search filters by name, venue, category, date range, and price range."""
    events_to_create = [
        {
            "event_code": "SRCH-1",
            "name": "Jazz Nights Live",
            "venue": "Blue Note Lounge",
            "category": "concert",
            "date_time": _future_iso(5),
            "ticket_price": 40.0,
            "seats_available": 80,
        },
        {
            "event_code": "SRCH-2",
            "name": "Cloud Architecture Conf",
            "venue": "Metro Convention Center",
            "category": "conference",
            "date_time": _future_iso(12),
            "ticket_price": 250.0,
            "seats_available": 400,
        },
        {
            "event_code": "SRCH-3",
            "name": "Championship Finals",
            "venue": "Metro Stadium",
            "category": "sports",
            "date_time": _future_iso(25),
            "ticket_price": 120.0,
            "seats_available": 1000,
        },
    ]
    for ev in events_to_create:
        res = client.post("/api/events", json=ev, headers=admin_headers)
        assert res.status_code == 201

    by_name = client.get("/api/events/search?name=jazz", headers=user_headers)
    assert by_name.status_code == 200
    assert [e["event_code"] for e in by_name.json()] == ["SRCH-1"]

    by_venue = client.get("/api/events/search?venue=metro", headers=user_headers)
    assert by_venue.status_code == 200
    assert [e["event_code"] for e in by_venue.json()] == ["SRCH-2", "SRCH-3"]

    by_category = client.get("/api/events/search?category=conference", headers=user_headers)
    assert by_category.status_code == 200
    assert [e["event_code"] for e in by_category.json()] == ["SRCH-2"]

    by_price = client.get(
        "/api/events/search?min_price=50&max_price=150",
        headers=user_headers,
    )
    assert by_price.status_code == 200
    assert [e["event_code"] for e in by_price.json()] == ["SRCH-3"]

    start = (datetime.now(timezone.utc) + timedelta(days=10)).isoformat()
    end = (datetime.now(timezone.utc) + timedelta(days=15)).isoformat()
    by_dates = client.get(
        "/api/events/search",
        params={"start_date": start, "end_date": end},
        headers=user_headers,
    )
    assert by_dates.status_code == 200
    assert [e["event_code"] for e in by_dates.json()] == ["SRCH-2"]


def test_update_event_admin_only_and_unique_code(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    """Admin can update an event; duplicate event_code across events is rejected."""
    ev1 = client.post(
        "/api/events",
        json={
            "event_code": "UPD-1",
            "name": "Original Show",
            "venue": "Hall A",
            "category": "theatre",
            "date_time": _future_iso(7),
            "ticket_price": 55.0,
            "seats_available": 120,
        },
        headers=admin_headers,
    ).json()
    client.post(
        "/api/events",
        json={
            "event_code": "UPD-2",
            "name": "Second Show",
            "venue": "Hall B",
            "category": "theatre",
            "date_time": _future_iso(8),
            "ticket_price": 65.0,
            "seats_available": 100,
        },
        headers=admin_headers,
    )

    forbidden = client.put(
        f"/api/events/{ev1['id']}",
        json={"name": "Hacked"},
        headers=user_headers,
    )
    assert forbidden.status_code == 403

    conflict = client.put(
        f"/api/events/{ev1['id']}",
        json={"event_code": "UPD-2"},
        headers=admin_headers,
    )
    assert conflict.status_code == 409

    updated = client.put(
        f"/api/events/{ev1['id']}",
        json={
            "event_code": "UPD-1",
            "name": "Updated Gala Show",
            "ticket_price": 70.0,
        },
        headers=admin_headers,
    )
    assert updated.status_code == 200
    assert updated.json()["name"] == "Updated Gala Show"
    assert updated.json()["ticket_price"] == 70.0


def test_delete_event_admin_only(
    client: TestClient,
    admin_headers: dict[str, str],
    user_headers: dict[str, str],
) -> None:
    """Admin can delete an event; standard user receives 403; missing event returns 404."""
    ev = client.post(
        "/api/events",
        json={
            "event_code": "DEL-1",
            "name": "Temp Event",
            "venue": "Studio",
            "category": "concert",
            "date_time": _future_iso(6),
            "ticket_price": 30.0,
            "seats_available": 50,
        },
        headers=admin_headers,
    ).json()

    forbidden = client.delete(f"/api/events/{ev['id']}", headers=user_headers)
    assert forbidden.status_code == 403

    deleted = client.delete(f"/api/events/{ev['id']}", headers=admin_headers)
    assert deleted.status_code == 200

    missing = client.delete(f"/api/events/{ev['id']}", headers=admin_headers)
    assert missing.status_code == 404
