"""Pytest configuration and shared fixtures using file-based SQLite databases."""

from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker

import app.models  # noqa: F401 - register ORM models on Base.metadata
from app.core.database import Base, get_db
from app.core.security import create_access_token, hash_password
from app.main import app
from app.models.user import User


@pytest.fixture()
def db_session(tmp_path: Path) -> Generator[Session, None, None]:
    """Provide an isolated file-backed SQLite database session per test."""
    db_file = tmp_path / "test_event_booking.db"
    test_engine = create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False},
    )

    @event.listens_for(test_engine, "connect")
    def _enable_sqlite_fks(dbapi_connection, _connection_record) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=test_engine)
        test_engine.dispose()


@pytest.fixture()
def client(db_session: Session) -> Generator[TestClient, None, None]:
    """Provide a FastAPI TestClient wired to the isolated test database session."""

    def _override_get_db() -> Generator[Session, None, None]:
        yield db_session

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def _create_user(db_session: Session, name: str, email: str, role: str = "user") -> User:
    """Persist a test user in the database and return the model instance."""
    user = User(
        name=name,
        email=email,
        password_hash=hash_password("Password123!"),
        role=role,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture()
def regular_user(db_session: Session) -> User:
    """Create and return a standard user account."""
    return _create_user(db_session, "Regular User", "user@example.com", role="user")


@pytest.fixture()
def second_user(db_session: Session) -> User:
    """Create and return a second standard user account for ownership tests."""
    return _create_user(db_session, "Second User", "second@example.com", role="user")


@pytest.fixture()
def admin_user(db_session: Session) -> User:
    """Create and return an admin user account."""
    return _create_user(db_session, "Admin User", "admin@example.com", role="admin")


@pytest.fixture()
def user_headers(regular_user: User) -> dict[str, str]:
    """Authorization header for a standard user."""
    token = create_access_token(user_id=regular_user.id, role=regular_user.role)
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def second_user_headers(second_user: User) -> dict[str, str]:
    """Authorization header for the second standard user."""
    token = create_access_token(user_id=second_user.id, role=second_user.role)
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def admin_headers(admin_user: User) -> dict[str, str]:
    """Authorization header for an admin user."""
    token = create_access_token(user_id=admin_user.id, role=admin_user.role)
    return {"Authorization": f"Bearer {token}"}

