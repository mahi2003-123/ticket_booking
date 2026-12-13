"""Database seed helpers for initial admin account and sample data."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import hash_password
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
