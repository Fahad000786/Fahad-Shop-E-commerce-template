"""
Async SQLAlchemy engine and session factory for Fahad Shop.

The database URL comes from settings (PostgreSQL + asyncpg in production;
SQLite + aiosqlite in tests when PostgreSQL is unavailable).
"""

from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.core.config import settings

engine = create_async_engine(
    settings.database_url,
    echo=False,
    pool_pre_ping=True,
)

async_session_factory = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


async def init_db() -> None:
    """Create all tables defined on the metadata.

    In production, schema changes are managed by Alembic migrations. This helper
    is mainly useful for tests and local development against SQLite.
    """
    from app.db.base import Base  # noqa: F401  (ensure models are imported)

    import app.models  # noqa: F401  (register all models with Base.metadata)

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
