"""Shared UTC datetime normalization helpers for SQLite-backed models and schemas."""

from datetime import datetime, timezone


def utc_now_naive() -> datetime:
    """Return current UTC timestamp stripped of tzinfo for consistent SQLite comparisons."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


def to_utc_naive(dt: datetime) -> datetime:
    """Convert any datetime to naive UTC."""
    if dt.tzinfo is not None:
        return dt.astimezone(timezone.utc).replace(tzinfo=None)
    return dt


def to_utc_aware(dt: datetime) -> datetime:
    """Attach UTC timezone info if missing, or convert to UTC."""
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)
