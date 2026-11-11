"""
Environment-based configuration for Fahad Shop.

Built on pydantic-settings. All configuration comes from environment variables
or a .env file. Production secrets must never be stored in source code.
"""

from functools import lru_cache
from typing import List

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    # ------------------------------------------------------------------ app
    app_name: str = "Fahad Shop API"
    app_version: str = "1.0.0"
    environment: str = Field("development", description="development | staging | production")
    debug: bool = True
    api_v1_str: str = "/api/v1"

    # ------------------------------------------------------------------ db
    database_url: str = Field(
        "postgresql+asyncpg://fahad:fahad_dev_password@localhost:5432/fahad_shop",
        description="Async SQLAlchemy database URL",
    )
    database_test_url: str = Field(
        "sqlite+aiosqlite:///./test.db",
        description="Test database URL (overridden in tests)",
    )

    # ------------------------------------------------------------------ redis / celery
    redis_url: str = "redis://localhost:6379/0"
    celery_broker_url: str = "redis://localhost:6379/1"
    celery_result_backend: str = "redis://localhost:6379/2"

    # ------------------------------------------------------------------ security / jwt
    secret_key: str = Field(
        "change-me-in-production-min-32-chars",
        description="Secret for signing JWTs (must be set in production)",
    )
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7
    refresh_token_rotation: bool = True

    # Argon2 parameters
    argon2_time_cost: int = 3
    argon2_memory_cost: int = 65536
    argon2_parallelism: int = 4

    # ------------------------------------------------------------------ cors
    cors_origins: List[str] = Field(
        ["http://localhost:5173", "http://127.0.0.1:5173"],
        description="Allowed CORS origins (comma-separated in env vars)",
    )

    # ------------------------------------------------------------------ cookies
    session_cookie_name: str = "fahad_session"
    cookie_secure: bool = False
    cookie_same_site: str = "lax"

    # ------------------------------------------------------------------ payments
    cod_enabled: bool = True
    mock_payment_enabled: bool = True
    stripe_secret_key: str | None = None
    stripe_webhook_secret: str | None = None

    # ------------------------------------------------------------------ shipping / tax (minor currency units, e.g. paisa for PKR)
    shipping_standard_minor_units: int = 25000
    shipping_express_minor_units: int = 45000
    shipping_same_day_minor_units: int = 90000
    free_shipping_threshold_minor_units: int = 500000
    tax_rate_percent: int = 0

    # ------------------------------------------------------------------ rate limiting
    rate_limit_enabled: bool = True
    rate_limit_auth: str = "5/minute"
    rate_limit_general: str = "100/minute"

    # ------------------------------------------------------------------ email
    smtp_host: str = "localhost"
    smtp_port: int = 1025
    smtp_user: str = ""
    smtp_password: str = ""
    mail_from: str = "noreply@fahadshop.pk"
    mail_from_name: str = "Fahad Shop"

    model_config = {
        "env_file": ".env",
        "env_file_encoding": "utf-8",
        "case_sensitive": False,
        "extra": "ignore",
    }


@lru_cache
def get_settings() -> Settings:
    """Cached settings instance."""
    return Settings()


settings = get_settings()
