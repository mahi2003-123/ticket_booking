"""Business logic for creating, listing, searching, updating, and deleting events."""

from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.event import Event
from app.schemas.event import EventCreate, EventUpdate, to_utc_naive


def _utc_now_naive() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _ensure_unique_event_code(db: Session, event_code: str, exclude_event_id: int | None = None) -> None:
    query = select(Event).where(Event.event_code == event_code)
    if exclude_event_id is not None:
        query = query.where(Event.id != exclude_event_id)
    existing = db.scalar(query)
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"An event with event code '{event_code}' already exists",
        )


def get_event_or_404(db: Session, event_id: int) -> Event:
    """Fetch an event by ID or raise 404 Not Found."""
    event = db.get(Event, event_id)
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Event with ID {event_id} was not found",
        )
    return event


def create_event(db: Session, payload: EventCreate) -> Event:
    """Create a new event after verifying event code uniqueness."""
    _ensure_unique_event_code(db, payload.event_code)

    event = Event(
        event_code=payload.event_code,
        name=payload.name,
        venue=payload.venue,
        category=payload.category,
        date_time=to_utc_naive(payload.date_time),
        ticket_price=payload.ticket_price,
        seats_available=payload.seats_available,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


def list_upcoming_events(db: Session, include_past: bool = False) -> list[Event]:
    """Return all upcoming events (or all events when include_past=True) sorted by date."""
    query = select(Event)
    if not include_past:
        query = query.where(Event.date_time > _utc_now_naive())
    query = query.order_by(Event.date_time.asc())
    return list(db.scalars(query).all())


def search_events(
    db: Session,
    *,
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    start_date: datetime | None = None,
    end_date: datetime | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
    include_past: bool = False,
) -> list[Event]:
    """Search events using optional name, venue, category, date range, and price filters."""
    query = select(Event)
    if not include_past:
        query = query.where(Event.date_time > _utc_now_naive())
    if name:
        query = query.where(Event.name.ilike(f"%{name.strip()}%"))
    if venue:
        query = query.where(Event.venue.ilike(f"%{venue.strip()}%"))
    if category:
        query = query.where(Event.category == category.strip().lower())
    if start_date is not None:
        query = query.where(Event.date_time >= to_utc_naive(start_date))
    if end_date is not None:
        query = query.where(Event.date_time <= to_utc_naive(end_date))
    if min_price is not None:
        query = query.where(Event.ticket_price >= min_price)
    if max_price is not None:
        query = query.where(Event.ticket_price <= max_price)

    query = query.order_by(Event.date_time.asc())
    return list(db.scalars(query).all())


def update_event(db: Session, event_id: int, payload: EventUpdate) -> Event:
    """Update an existing event while preserving event code uniqueness."""
    event = get_event_or_404(db, event_id)
    updates = payload.model_dump(exclude_unset=True)

    if "event_code" in updates and updates["event_code"] is not None:
        _ensure_unique_event_code(db, updates["event_code"], exclude_event_id=event.id)

    if "date_time" in updates and updates["date_time"] is not None:
        updates["date_time"] = to_utc_naive(updates["date_time"])

    for field, value in updates.items():
        setattr(event, field, value)

    db.commit()
    db.refresh(event)
    return event


def delete_event(db: Session, event_id: int) -> None:
    """Delete an event by ID."""
    event = get_event_or_404(db, event_id)
    db.delete(event)
    db.commit()
