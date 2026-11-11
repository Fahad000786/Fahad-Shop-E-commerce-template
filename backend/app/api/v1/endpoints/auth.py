# Authentication endpoints.

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db, get_current_active_user
from app.core.security import decode_token
from app.db.session import async_session_factory
from app.repositories.implementations.unit_of_work import UnitOfWork
from app.schemas.auth import (
    UserRegister,
    UserLogin,
    Token,
    TokenRefresh,
    UserOut,
    PasswordChange,
    PasswordResetRequest,
    PasswordResetConfirm,
)
from app.services.auth_service import AuthService

router = APIRouter()


def _auth_service(session: AsyncSession = Depends(get_db)) -> AuthService:
    return AuthService(UnitOfWork(session))


@router.post("/register", response_model=Token, status_code=status.HTTP_201_CREATED)
async def register(
    payload: UserRegister,
    auth: AuthService = Depends(_auth_service),
):
    user = await auth.register(
        email=payload.email,
        full_name=payload.full_name,
        password=payload.password,
        phone=payload.phone,
    )
    # Auto-login after registration: issue access + refresh tokens and persist
    # the refresh token hash (consistent with login) so refresh/logout work.
    from app.core.security import create_access_token, create_refresh_token, hash_token
    from datetime import datetime, timezone, timedelta
    from app.models.refresh_token import RefreshToken

    access = create_access_token(
        subject=user.id,
        extra_claims={"email": user.email, "role": user.role},
    )
    refresh = create_refresh_token(subject=user.id)
    auth.uow.session.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_token(refresh),
            expires_at=datetime.now(timezone.utc)
            + timedelta(days=15),  # short-lived registration session
        )
    )
    await auth.uow.session.flush()
    return Token(
        access_token=access,
        refresh_token=refresh,
        token_type="bearer",
        expires_in=60 * 15,
    )


@router.post("/login", response_model=Token)
async def login(
    payload: UserLogin,
    request: Request,
    auth: AuthService = Depends(_auth_service),
):
    return await auth.login(email=payload.email, password=payload.password, request=request)


@router.post("/refresh", response_model=Token)
async def refresh(
    payload: TokenRefresh,
    request: Request,
    auth: AuthService = Depends(_auth_service),
):
    return await auth.refresh(refresh_token=payload.refresh_token, request=request)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(
    payload: TokenRefresh,
    auth: AuthService = Depends(_auth_service),
):
    await auth.logout(refresh_token=payload.refresh_token)
    return None


@router.get("/me", response_model=UserOut)
async def me(current_user: dict = Depends(get_current_active_user)):
    # current_user is a dict of claims; load the full user record.
    from uuid import UUID
    from app.services.user_service import UserService
    from app.db.session import async_session_factory

    async with async_session_factory() as session:
        service = UserService(UnitOfWork(session))
        user = await service.get_profile(UUID(current_user["id"]))
    return user


@router.post("/password/change", status_code=status.HTTP_204_NO_CONTENT)
async def change_password(
    payload: PasswordChange,
    current_user: dict = Depends(get_current_active_user),
    auth: AuthService = Depends(_auth_service),
):
    from uuid import UUID
    await auth.change_password(
        user_id=UUID(current_user["id"]),
        current_password=payload.current_password,
        new_password=payload.new_password,
    )
    return None


@router.post("/password/forgot", status_code=status.HTTP_204_NO_CONTENT)
async def forgot_password(
    payload: PasswordResetRequest,
    auth: AuthService = Depends(_auth_service),
):
    await auth.request_password_reset(email=payload.email)
    return None


@router.post("/password/reset", status_code=status.HTTP_204_NO_CONTENT)
async def reset_password(
    payload: PasswordResetConfirm,
    auth: AuthService = Depends(_auth_service),
):
    await auth.reset_password(token=payload.token, new_password=payload.new_password)
    return None
