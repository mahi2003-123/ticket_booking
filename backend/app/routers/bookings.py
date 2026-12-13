"""Booking and seat management API endpoints."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_admin
from app.models.user import User
from app.schemas.booking import AddSeatsRequest, BookingResponse, BookTicketsRequest
from app.schemas.event import EventResponse
from app.services import booking_service

router = APIRouter(prefix="/api", tags=["Bookings"])


@router.post(
    "/events/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
)
def book_event_tickets(
    event_id: int,
    payload: BookTicketsRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BookingResponse:
    """Book one or more tickets for an upcoming event."""
    booking = booking_service.book_tickets(db, current_user, event_id, payload.tickets)
    return BookingResponse.model_validate(booking)


@router.post("/events/{event_id}/add-seats", response_model=EventResponse)
def add_event_seats(
    event_id: int,
    payload: AddSeatsRequest,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> EventResponse:
    """Add seats to an event's available capacity (Admin only)."""
    event = booking_service.add_seats(db, event_id, payload.seats)
    return EventResponse.model_validate(event)


@router.get("/bookings/me", response_model=list[BookingResponse])
def get_my_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[BookingResponse]:
    """Return all bookings made by the currently logged-in user."""
    bookings = booking_service.list_user_bookings(db, current_user.id)
    return [BookingResponse.model_validate(b) for b in bookings]


@router.post("/bookings/{booking_id}/cancel", response_model=BookingResponse)
def cancel_my_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BookingResponse:
    """Cancel a booking made by the logged-in user before the event starts."""
    booking = booking_service.cancel_booking(db, current_user, booking_id)
    return BookingResponse.model_validate(booking)
