"""Business logic for ticket booking, seat replenishment, and booking cancellation."""

from fastapi import HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session, joinedload

from app.core.datetime_utils import utc_now_naive
from app.models.booking import Booking
from app.models.event import Event
from app.models.user import User
from app.services.event_service import get_event_or_404


def _get_booking_with_event_or_404(db: Session, booking_id: int) -> Booking:
    """Fetch a booking joined with its event or raise 404 Not Found."""
    booking = db.scalar(
        select(Booking).options(joinedload(Booking.event)).where(Booking.id == booking_id)
    )
    if booking is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Booking with ID {booking_id} was not found",
        )
    return booking


def book_tickets(db: Session, user: User, event_id: int, tickets: int) -> Booking:
    """Book tickets for an upcoming event and atomically decrement available seats."""
    event = get_event_or_404(db, event_id)

    if event.date_time <= utc_now_naive():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Past events cannot be booked",
        )

    if tickets > event.seats_available:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Requested {tickets} tickets, but only {event.seats_available} seats are available",
        )

    result = db.execute(
        update(Event)
        .where(Event.id == event_id, Event.seats_available >= tickets)
        .values(seats_available=Event.seats_available - tickets)
    )
    if result.rowcount == 0:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Not enough seats available for this event",
        )

    total_price = round(event.ticket_price * tickets, 2)
    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=tickets,
        total_price=total_price,
        status="confirmed",
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)

    return _get_booking_with_event_or_404(db, booking.id)


def add_seats(db: Session, event_id: int, seats: int) -> Event:
    """Increase available seat inventory for an event."""
    event = get_event_or_404(db, event_id)
    event.seats_available += seats
    db.commit()
    db.refresh(event)
    return event


def list_user_bookings(db: Session, user_id: int) -> list[Booking]:
    """Return all bookings belonging to the given user, newest first."""
    query = (
        select(Booking)
        .options(joinedload(Booking.event))
        .where(Booking.user_id == user_id)
        .order_by(Booking.booked_at.desc(), Booking.id.desc())
    )
    return list(db.scalars(query).all())


def cancel_booking(db: Session, user: User, booking_id: int) -> Booking:
    """Cancel a confirmed booking owned by the caller before the event starts."""
    booking = _get_booking_with_event_or_404(db, booking_id)

    if booking.user_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the user who made this booking can cancel it",
        )

    if booking.status == "cancelled":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This booking is already cancelled",
        )

    if booking.event.date_time <= utc_now_naive():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot cancel a booking after the event has already started",
        )

    booking.status = "cancelled"
    booking.event.seats_available += booking.tickets
    db.commit()
    db.refresh(booking)
    return booking
