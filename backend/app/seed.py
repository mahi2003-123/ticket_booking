"""Database seed helpers for initial admin account and sample upcoming events."""

from datetime import timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.datetime_utils import utc_now_naive
from app.core.security import hash_password
from app.models.event import Event
from app.models.user import User


def ensure_default_admin(db: Session) -> User:
    """Create the default admin account if it does not already exist."""
    admin_email = settings.default_admin_email.strip().lower()
    existing_admin = db.scalar(select(User).where(User.email == admin_email))
    if existing_admin is not None:
        return existing_admin

    admin_user = User(
        name=settings.default_admin_name,
        email=admin_email,
        password_hash=hash_password(settings.default_admin_password),
        role="admin",
    )
    db.add(admin_user)
    db.commit()
    db.refresh(admin_user)
    return admin_user


def ensure_sample_events(db: Session) -> list[Event]:
    """Seed realistic upcoming events once when the events table is empty."""
    existing_event_id = db.scalar(select(Event.id).limit(1))
    if existing_event_id is not None:
        return []

    now = utc_now_naive()
    samples = [
        Event(
            event_code="CON-2026-01",
            name="Midnight Philharmonic Live",
            venue="Grand Symphony Hall",
            category="concert",
            date_time=now + timedelta(days=5),
            ticket_price=85.0,
            seats_available=120,
        ),
        Event(
            event_code="CONF-2026-02",
            name="AI & Distributed Systems Summit",
            venue="Metro Tech Convention Center",
            category="conference",
            date_time=now + timedelta(days=11),
            ticket_price=199.0,
            seats_available=250,
        ),
        Event(
            event_code="SPT-2026-03",
            name="Premier League Night Derby",
            venue="National Arena Stadium",
            category="sports",
            date_time=now + timedelta(days=16),
            ticket_price=65.0,
            seats_available=45,
        ),
        Event(
            event_code="THT-2026-04",
            name="The Glass Menagerie Revival",
            venue="Royal Lyric Theatre",
            category="theatre",
            date_time=now + timedelta(days=22),
            ticket_price=55.0,
            seats_available=80,
        ),
    ]
    db.add_all(samples)
    db.commit()
    return samples
