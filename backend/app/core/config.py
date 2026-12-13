"""Application configuration settings loaded from environment variables."""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Central configuration for the Event Ticket Booking System API."""

    app_name: str = "Event Ticket Booking System"
    database_url: str = "sqlite:///./event_booking.db"
    jwt_secret_key: str = "dev-secret-key-change-in-production-use-32-chars-min"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 120
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Default seeded admin credentials for local development & evaluation
    default_admin_name: str = "System Admin"
    default_admin_email: str = "admin@eventhub.com"
    default_admin_password: str = "Admin@123"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")


settings = Settings()
