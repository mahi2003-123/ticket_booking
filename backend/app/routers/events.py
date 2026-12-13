"""Event management and discovery endpoints."""

from datetime import datetime

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.models.user import User
from app.schemas.event import EventCreate, EventResponse, EventUpdate
from app.services import event_service

router = APIRouter(prefix="/api/events", tags=["Events"])


@router.post("", response_model=EventResponse, status_code=status.HTTP_201_CREATED)
def create_event(
    payload: EventCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> EventResponse:
    """Create a new event (Admin only)."""
    event = event_service.create_event(db, payload)
    return EventResponse.model_validate(event)


@router.get("", response_model=list[EventResponse])
def list_events(
    include_past: bool = Query(default=False, description="Include past events when true"),
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> list[EventResponse]:
    """List upcoming events (protected)."""
    events = event_service.list_upcoming_events(db, include_past=include_past)
    return [EventResponse.model_validate(ev) for ev in events]


@router.get("/search", response_model=list[EventResponse])
def search_events(
    name: str | None = Query(default=None),
    venue: str | None = Query(default=None),
    category: str | None = Query(default=None),
    start_date: datetime | None = Query(default=None),
    end_date: datetime | None = Query(default=None),
    min_price: float | None = Query(default=None, ge=0),
    max_price: float | None = Query(default=None, ge=0),
    include_past: bool = Query(default=False),
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> list[EventResponse]:
    """Search events by name, venue, category, date range, or price range."""
    events = event_service.search_events(
        db,
        name=name,
        venue=venue,
        category=category,
        start_date=start_date,
        end_date=end_date,
        min_price=min_price,
        max_price=max_price,
        include_past=include_past,
    )
    return [EventResponse.model_validate(ev) for ev in events]


@router.put("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: int,
    payload: EventUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> EventResponse:
    """Update an existing event's details (Admin only)."""
    event = event_service.update_event(db, event_id, payload)
    return EventResponse.model_validate(event)


@router.delete("/{event_id}")
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> dict[str, str]:
    """Delete an event (Admin only)."""
    event_service.delete_event(db, event_id)
    return {"message": "Event deleted successfully"}
