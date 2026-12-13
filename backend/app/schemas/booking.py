"""Booking and seat management request/response schemas."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, StrictInt, field_validator

from app.core.datetime_utils import to_utc_aware


class BookTicketsRequest(BaseModel):
    """Payload for booking one or more whole-number tickets."""

    tickets: StrictInt = Field(..., ge=1, description="Whole number of tickets to book")


class AddSeatsRequest(BaseModel):
    """Payload for adding seats to an existing event."""

    seats: StrictInt = Field(..., ge=1, description="Whole number of seats to add")


class BookingEventSummary(BaseModel):
    """Compact event metadata embedded in booking responses."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    date_time: datetime
    ticket_price: float

    @field_validator("date_time", mode="after")
    @classmethod
    def ensure_utc(cls, value: datetime) -> datetime:
        return to_utc_aware(value)


class BookingResponse(BaseModel):
    """Serialized booking record including status and event summary."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    event_id: int
    tickets: int
    total_price: float
    booked_at: datetime
    status: str
    event: BookingEventSummary

    @field_validator("booked_at", mode="after")
    @classmethod
    def ensure_utc(cls, value: datetime) -> datetime:
        return to_utc_aware(value)
