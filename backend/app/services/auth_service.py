"""
Authentication business logic.

- Registration (Argon2-hashed password)
- Login (access + refresh token, refresh token stored hashed)
- Refresh token rotation + revocation
- Logout, password change, forgot / reset password
"""

from datetime import datetime, timedelta, timezone
from typing import Optional
from pydantic import UUID4

from fastapi import Request

from app.core.config import settings
from app.core.exceptions import (
    AlreadyExistsError,
    AuthenticationError,
    InvalidCredentialsError,
    NotFoundError,
    TokenExpiredError,
)
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    hash_token,
    verify_password,
    verify_token_hash,
)
from app.repositories.implementations.unit_of_work import UnitOfWork
from app.models.refresh_token import RefreshToken
from app.models.user import User


class AuthService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    # ------------------------------------------------------------------ register
    async def register(self, *, email: str, full_name: str, password: str, phone: Optional[str] = None) -> User:
        email = email.strip().lower()
        async with self.uow:
            existing = await self.uow.users.get_by_email(email)
            if existing:
                raise AlreadyExistsError(resource="Account with this email")
            user = User(
                email=email,
                full_name=full_name,
                phone=phone,
                password_hash=hash_password(password),
                role="customer",
                is_active=True,
                is_email_verified=False,
            )
            await self.uow.users.add(user)
            await self.uow.commit()
            await self.uow.session.refresh(user)
        return user

    # ------------------------------------------------------------------ login
    async def login(self, *, email: str, password: str, request: Optional[Request] = None) -> dict:
        email = email.strip().lower()
        async with self.uow:
            user = await self.uow.users.get_by_email(email)
            if not user or not user.password_hash or not verify_password(password, user.password_hash):
                raise InvalidCredentialsError()
            if not user.is_active:
                raise AuthenticationError(message="Account is deactivated.")

            user.last_login_at = datetime.now(timezone.utc)
            await self.uow.users.update(user)

            access_token = create_access_token(
                subject=user.id,
                extra_claims={"email": user.email, "role": user.role},
            )
            refresh_token = create_refresh_token(subject=user.id)

            # Store refresh token (hashed) for rotation / revocation
            rt = RefreshToken(
                user_id=user.id,
                token_hash=hash_token(refresh_token),
                expires_at=datetime.now(timezone.utc)
                + timedelta(days=settings.refresh_token_expire_days),
                user_agent=request.headers.get("user-agent") if request else None,
                ip_address=request.client.host if request and request.client else None,
            )
            self.uow.session.add(rt)
            await self.uow.commit()
            await self.uow.session.refresh(user)

        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer",
            "expires_in": settings.access_token_expire_minutes * 60,
            "user": user,
        }

    # ------------------------------------------------------------------ refresh (rotation)
    async def refresh(self, *, refresh_token: str, request: Optional[Request] = None) -> dict:
        # 1. Verify the JWT signature / expiry
        try:
            payload = decode_token(refresh_token)
        except Exception:
            raise TokenExpiredError()

        if payload.get("type") != "refresh":
            raise AuthenticationError(message="Invalid token type")

        user_id = payload.get("sub")
        if not user_id:
            raise AuthenticationError(message="Invalid refresh token")
        try:
            user_id = UUID4(user_id)
        except ValueError:
            raise AuthenticationError(message="Invalid refresh token")

        # 2. Find a non-revoked, non-expired stored token matching the hash
        async with self.uow:
            stored = await self.uow.session.execute(
                __import__("sqlalchemy").select(RefreshToken).where(
                    RefreshToken.user_id == user_id,
                    RefreshToken.revoked_at.is_(None),
                )
            )
            candidates = stored.scalars().all()
            matched = None
            for rt in candidates:
                if verify_token_hash(refresh_token, rt.token_hash):
                    matched = rt
                    break
            if not matched:
                raise AuthenticationError(message="Refresh token revoked or invalid")
            if matched.is_expired:
                raise TokenExpiredError()

            # 3. Rotate: revoke the old token, issue a new pair
            matched.revoked_at = datetime.now(timezone.utc)
            await self.uow.session.flush()

            new_access = create_access_token(
                subject=user_id,
                extra_claims={"email": payload.get("email"), "role": payload.get("role")},
            )
            new_refresh = create_refresh_token(subject=user_id)
            new_rt = RefreshToken(
                user_id=user_id,
                token_hash=hash_token(new_refresh),
                expires_at=datetime.now(timezone.utc)
                + timedelta(days=settings.refresh_token_expire_days),
                user_agent=request.headers.get("user-agent") if request else None,
                ip_address=request.client.host if request and request.client else None,
            )
            self.uow.session.add(new_rt)
            await self.uow.commit()

        return {
            "access_token": new_access,
            "refresh_token": new_refresh,
            "token_type": "bearer",
            "expires_in": settings.access_token_expire_minutes * 60,
        }

    # ------------------------------------------------------------------ logout
    async def logout(self, *, refresh_token: str) -> None:
        try:
            payload = decode_token(refresh_token)
        except Exception:
            return  # logout is idempotent
        user_id = payload.get("sub")
        if not user_id:
            return
        try:
            user_id = UUID4(user_id)
        except ValueError:
            return
        async with self.uow:
            stored = await self.uow.session.execute(
                __import__("sqlalchemy").select(RefreshToken).where(
                    RefreshToken.user_id == user_id,
                    RefreshToken.revoked_at.is_(None),
                )
            )
            for rt in stored.scalars().all():
                if verify_token_hash(refresh_token, rt.token_hash):
                    rt.revoked_at = datetime.now(timezone.utc)
            await self.uow.commit()

    # ------------------------------------------------------------------ password change
    async def change_password(self, *, user_id: UUID4, current_password: str, new_password: str) -> None:
        async with self.uow:
            user = await self.uow.users.get(user_id)
            if not user or not user.password_hash:
                raise NotFoundError(resource="User")
            if not verify_password(current_password, user.password_hash):
                raise InvalidCredentialsError()
            user.password_hash = hash_password(new_password)
            await self.uow.users.update(user)
            await self.uow.commit()

    # ------------------------------------------------------------------ forgot / reset password
    async def request_password_reset(self, *, email: str) -> None:
        """Generate a password-reset token. In production this token is emailed.

        For development we return nothing sensitive; the reset endpoint accepts
        the token directly.
        """
        email = email.strip().lower()
        async with self.uow:
            user = await self.uow.users.get_by_email(email)
            if not user:
                return  # do not leak whether an email exists
            # Token embedded with user id + expiry; signed with the app secret.
            token = create_access_token(
                subject=str(user.id),
                expires_delta=timedelta(minutes=30),
                extra_claims={"type": "password_reset"},
            )
            # NOTE: In production, send ``token`` via email/SMS here.
            self._reset_tokens[user.id] = (token, datetime.now(timezone.utc) + timedelta(minutes=30))

    async def reset_password(self, *, token: str, new_password: str) -> None:
        payload = decode_token(token)
        if payload.get("type") != "password_reset":
            raise AuthenticationError(message="Invalid reset token")
        user_id = payload.get("sub")
        async with self.uow:
            user = await self.uow.users.get(user_id)
            if not user:
                raise NotFoundError(resource="User")
            user.password_hash = hash_password(new_password)
            await self.uow.users.update(user)
            await self.uow.commit()

    # In-memory reset token store (dev only). Production: use email + Redis.
    _reset_tokens: dict = {}
