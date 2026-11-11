"""Authentication endpoint tests."""

import pytest
from uuid import UUID


@pytest.mark.asyncio
async def test_register_then_login(client, db_session):
    from app.core.security import hash_password

    # Register
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "New Buyer",
            "email": "newbuyer@fahadshop.pk",
            "password": "Password@1234",
        },
    )
    assert reg.status_code == 201, reg.text
    body = reg.json()
    assert "access_token" in body
    assert "refresh_token" in body

    # User persisted
    from app.models.user import User
    from sqlalchemy import select

    result = await db_session.execute(
        select(User).where(User.email == "newbuyer@fahadshop.pk")
    )
    user = result.scalar_one_or_none()
    assert user is not None
    assert user.full_name == "New Buyer"
    assert user.password_hash is not None
    assert user.password_hash != "Password@1234"  # hashed

    # Login
    login = await client.post(
        "/api/v1/auth/login",
        json={"email": "newbuyer@fahadshop.pk", "password": "Password@1234"},
    )
    assert login.status_code == 200, login.text
    login_body = login.json()
    assert login_body["token_type"] == "bearer"

    # Wrong password
    bad = await client.post(
        "/api/v1/auth/login",
        json={"email": "newbuyer@fahadshop.pk", "password": "WrongPass@1234"},
    )
    assert bad.status_code == 401

    # Duplicate email
    dup = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Dup",
            "email": "newbuyer@fahadshop.pk",
            "password": "Password@1234",
        },
    )
    assert dup.status_code == 409


@pytest.mark.asyncio
async def test_refresh_rotation(client, auth_headers, seed_user):
    _, access, refresh = auth_headers

    # Rotate refresh token
    rotated = await client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": refresh},
    )
    assert rotated.status_code == 200, rotated.text
    new_tokens = rotated.json()
    assert new_tokens["access_token"] != access
    assert new_tokens["refresh_token"] != refresh

    # Old refresh token now revoked
    revoked = await client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": refresh},
    )
    assert revoked.status_code == 401


@pytest.mark.asyncio
async def test_protected_me_requires_auth(client):
    me = await client.get("/api/v1/users/me")
    assert me.status_code == 401
