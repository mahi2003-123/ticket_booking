"""Event request and response schemas with UTC datetime normalization."""

from datetime import datetime, timezone

from pydantic import BaseModel, ConfigDict, Field, field_validator


def to_utc_naive(dt: datetime) -> datetime:
    """Normalize a datetime to naive UTC for consistent SQLite storage and queries."""
    if dt.tzinfo is not None:
        return dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


def to_utc_aware(dt: datetime) -> datetime:
    """Ensure serialized datetimes explicitly carry UTC timezone info."""
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


class EventBase(BaseModel):
    """Shared validation rules for event payloads."""

    event_code: str = Field(..., min_length=2, max_length=64)
    name: str = Field(..., min_length=2, max_length=200)
    venue: str = Field(..., min_length=2, max_length=200)
    category: str = Field(..., min_length=2, max_length=64)
    date_time: datetime
    ticket_price: float = Field(..., ge=0)
    seats_available: int = Field(..., ge=0)

    @field_validator("event_code")
    @classmethod
    def normalize_event_code(cls, value: str) -> str:
        """Trim and uppercase event codes for consistent uniqueness checks."""
        cleaned = value.strip().upper()
        if len(cleaned) < 2:
            raise ValueError("Event code must be at least 2 characters")
        return cleaned

    @field_validator("name", "venue")
    @classmethod
    def strip_text(cls, value: str) -> str:
        """Trim whitespace from text fields."""
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Field must contain at least 2 non-whitespace characters")
        return cleaned

    @field_validator("category")
    @classmethod
    def normalize_category(cls, value: str) -> str:
        """Normalize category labels to lowercase."""
        cleaned = value.strip().lower()
        if len(cleaned) < 2:
            raise ValueError("Category must be at least 2 characters")
        return cleaned


class EventCreate(EventBase):
    """Payload for creating a new event."""


class EventUpdate(BaseModel):
    """Partial update payload for modifying an existing event."""

    event_code: str | None = Field(default=None, min_length=2, max_length=64)
    name: str | None = Field(default=None, min_length=2, max_length=200)
    venue: str | None = Field(default=None, min_length=2, max_length=200)
    category: str | None = Field(default=None, min_length=2, max_length=64)
    date_time: datetime | None = None
    ticket_price: float | None = Field(default=None, ge=0)
    seats_available: int | None = Field(default=None, ge=0)

    @field_validator("event_code")
    @classmethod
    def normalize_event_code(cls, value: str | None) -> str | None:
        return value.strip().upper() if value is not None else None

    @field_validator("name", "venue")
    @classmethod
    def strip_text(cls, value: str | None) -> str | None:
        return value.strip() if value is not None else None

    @field_validator("category")
    @classmethod
    def normalize_category(cls, value: str | None) -> str | None:
        return value.strip().lower() if value is not None else None


class EventResponse(BaseModel):
    """Serialized event details returned by API endpoints."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    date_time: datetime
    ticket_price: float
    seats_available: int
    created_at: datetime

    @field_validator("date_time", "created_at", mode="after")
    @classmethod
    def ensure_utc(cls, value: datetime) -> datetime:
        return to_utc_aware(value)
