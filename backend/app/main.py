"""FastAPI application entrypoint for the Event Ticket Booking System."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import app.models  # noqa: F401 - ensures SQLAlchemy models are registered before create_all
from app.core.config import settings
from app.core.database import Base, SessionLocal, engine
from app.routers import auth, bookings, events
from app.seed import ensure_default_admin, ensure_sample_events


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize database schema and ensure default admin and sample events exist."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        ensure_default_admin(db)
        ensure_sample_events(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="RESTful API for Event Ticket Booking System",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in settings.cors_origins.split(",") if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(events.router)
app.include_router(bookings.router)


@app.get("/health", tags=["Health"])
def health_check() -> dict[str, str]:
    """Return service health status."""
    return {"status": "ok"}
