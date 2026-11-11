"""
Pytest configuration for Fahad Shop.

Tests run against an in-memory SQLite database so they do not require a
running PostgreSQL instance. In CI / Docker, override DATABASE_URL to point at
PostgreSQL for integration verification.
"""

import asyncio
import os
import uuid
from datetime import datetime, timedelta, timezone
from typing import AsyncGenerator

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.main import app
from app.db.base import Base
from app.core.config import settings
from app.core.dependencies import get_db

TEST_DATABASE_URL = "sqlite+aiosqlite:///./test.db"
TEST_DB_PATH = TEST_DATABASE_URL.split("///", 1)[-1]


@pytest.fixture(scope="session")
def event_loop():
    loop = asyncio.new_event_loop()
    yield loop
    loop.close()


@pytest.fixture(scope="session")
async def test_engine():
    # Start every run with a clean database file so committed test data from a
    # previous run cannot collide with unique constraints.
    if os.path.exists(TEST_DB_PATH):
        os.remove(TEST_DB_PATH)
    engine = create_async_engine(TEST_DATABASE_URL)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield engine
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
    await engine.dispose()


@pytest.fixture
async def db_session(test_engine) -> AsyncGenerator[AsyncSession, None]:
    session_factory = async_sessionmaker(
        test_engine, class_=AsyncSession, expire_on_commit=False
    )
    session = session_factory()
    try:
        yield session
    finally:
        await session.rollback()
        await session.close()


@pytest.fixture
async def client(db_session):
    async def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(
        transport=transport, base_url="http://testserver", follow_redirects=True
    ) as ac:
        yield ac
    app.dependency_overrides.clear()


async def _get_or_create(session, model, **kwargs):
    """Fetch an existing row matching kwargs, otherwise create and flush it."""
    from sqlalchemy.exc import IntegrityError

    stmt = select(model)
    for key, value in kwargs.items():
        stmt = stmt.where(getattr(model, key) == value)
    existing = await session.scalar(stmt)
    if existing is not None:
        return existing
    instance = model(**kwargs)
    session.add(instance)
    try:
        await session.flush()
        await session.refresh(instance)
        return instance
    except IntegrityError:
        # Another test/committed row claimed the unique key first; roll back our
        # tentative insert and return the existing row instead.
        await session.rollback()
        session.expire_all()
        existing = await session.scalar(stmt)
        if existing is not None:
            return existing
        raise


@pytest.fixture
async def seed_user(db_session):
    from app.core.security import hash_password
    from app.models.user import User

    return await _get_or_create(
        db_session,
        User,
        email=f"buyer_{uuid.uuid4().hex[:8]}@fahadshop.pk",
        password_hash=hash_password("Password@1234"),
        full_name="Buyer One",
        role="customer",
        is_active=True,
        is_email_verified=True,
    )


@pytest.fixture
async def seed_admin(db_session):
    from app.core.security import hash_password
    from app.models.user import User

    return await _get_or_create(
        db_session,
        User,
        email="admin@fahadshop.pk",
        password_hash=hash_password("Admin@1234"),
        full_name="Admin User",
        role="admin",
        is_active=True,
        is_email_verified=True,
    )


@pytest.fixture
async def seed_category(db_session):
    from app.models.category import Category

    return await _get_or_create(
        db_session,
        Category,
        name="Tech",
        slug="tech",
        description="Tech items",
        is_active=True,
    )


@pytest.fixture
async def seed_product(db_session, seed_category):
    from app.models.product import Product
    from app.models.product_variant import ProductVariant

    product = await _get_or_create(
        db_session,
        Product,
        slug="test-headphones",
        category_id=seed_category.id,
        name="Test Headphones",
        description="A test product.",
        base_price_minor_units=1_899_900,
        brand="Aurel",
        status="active",
        featured=True,
    )
    variant = await _get_or_create(
        db_session,
        ProductVariant,
        sku="TEST-MID",
        product_id=product.id,
        name="Midnight",
        price_adjustment_minor_units=0,
        stock_quantity=10,
        reserved_quantity=0,
        is_active=True,
    )
    return product, variant


@pytest.fixture
async def auth_headers(client, seed_user, db_session):
    from app.core.security import create_access_token, create_refresh_token, hash_token
    from app.models.refresh_token import RefreshToken

    access = create_access_token(
        subject=seed_user.id,
        extra_claims={"email": seed_user.email, "role": seed_user.role},
    )
    refresh = create_refresh_token(subject=seed_user.id)
    db_session.add(
        RefreshToken(
            user_id=seed_user.id,
            token_hash=hash_token(refresh),
            expires_at=datetime.now(timezone.utc)
            + timedelta(days=settings.refresh_token_expire_days),
        )
    )
    await db_session.flush()
    return {"Authorization": f"Bearer {access}"}, access, refresh
