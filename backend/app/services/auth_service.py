"""Business logic for user registration and authentication."""

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User
from app.schemas.auth import AuthResponse, LoginRequest, RegisterRequest, UserResponse


def _build_auth_response(user: User) -> AuthResponse:
    """Create a JWT token response for an authenticated user."""
    token = create_access_token(user_id=user.id, role=user.role)
    return AuthResponse(access_token=token, user=UserResponse.model_validate(user))


def register_user(db: Session, payload: RegisterRequest) -> AuthResponse:
    """Create a new regular user account and return an auth token."""
    existing_user = db.scalar(select(User).where(User.email == payload.email))
    if existing_user is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    user = User(
        name=payload.name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role="user",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return _build_auth_response(user)


def authenticate_user(db: Session, payload: LoginRequest) -> AuthResponse:
    """Verify user credentials and issue a signed JWT access token."""
    user = db.scalar(select(User).where(User.email == payload.email))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    return _build_auth_response(user)
