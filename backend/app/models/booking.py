"""SQLAlchemy Booking model tracking ticket reservations and cancellations."""

from datetime import datetime

from sqlalchemy import DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.core.datetime_utils import utc_now_naive


class Booking(Base):
    """Represents a user's ticket booking for an event."""

    __tablename__ = "bookings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    event_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("events.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    tickets: Mapped[int] = mapped_column(Integer, nullable=False)
    total_price: Mapped[float] = mapped_column(Float, nullable=False)
    booked_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, default=utc_now_naive)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="confirmed")

    user = relationship("User", back_populates="bookings")
    event = relationship("Event", back_populates="bookings")
