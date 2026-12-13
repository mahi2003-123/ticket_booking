"""Event request and response schemas with shared validation helpers."""

from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.datetime_utils import to_utc_aware


def _normalize_code(value: str) -> str:
    cleaned = value.strip().upper()
    if len(cleaned) < 2:
        raise ValueError("Event code must be at least 2 characters")
    return cleaned


def _normalize_text(value: str) -> str:
    cleaned = value.strip()
    if len(cleaned) < 2:
        raise ValueError("Field must contain at least 2 non-whitespace characters")
    return cleaned


def _normalize_category(value: str) -> str:
    cleaned = value.strip().lower()
    if len(cleaned) < 2:
        raise ValueError("Category must be at least 2 characters")
    return cleaned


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
    def validate_event_code(cls, value: str) -> str:
        return _normalize_code(value)

    @field_validator("name", "venue")
    @classmethod
    def validate_text(cls, value: str) -> str:
        return _normalize_text(value)

    @field_validator("category")
    @classmethod
    def validate_category(cls, value: str) -> str:
        return _normalize_category(value)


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
    def validate_event_code(cls, value: str | None) -> str | None:
        return _normalize_code(value) if value is not None else None

    @field_validator("name", "venue")
    @classmethod
    def validate_text(cls, value: str | None) -> str | None:
        return _normalize_text(value) if value is not None else None

    @field_validator("category")
    @classmethod
    def validate_category(cls, value: str | None) -> str | None:
        return _normalize_category(value) if value is not None else None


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
