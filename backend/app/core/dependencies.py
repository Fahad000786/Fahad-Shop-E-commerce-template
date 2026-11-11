"""
FastAPI dependency providers.

Database sessions, current user resolution, pagination, and role-based access
control all live here so route handlers stay thin.
"""

from typing import Annotated, Any

from fastapi import Depends, Header, HTTPException, Query, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.exceptions import AuthenticationError, PermissionDeniedError
from app.core.logging import get_logger
from app.db.session import async_session_factory

logger = get_logger("dependencies")

# ---------------------------------------------------------------------------
# Security scheme
# ---------------------------------------------------------------------------
bearer_scheme = HTTPBearer(auto_error=False)


# ---------------------------------------------------------------------------
# Database session
# ---------------------------------------------------------------------------
async def get_db() -> AsyncSession:
    """Yield an async SQLAlchemy session per request."""
    async with async_session_factory() as session:
        try:
            yield session
        finally:
            await session.close()


# ---------------------------------------------------------------------------
# Pagination
# ---------------------------------------------------------------------------
class PaginationParams:
    def __init__(
        self,
        page: int = Query(1, ge=1, description="Page number"),
        page_size: int = Query(20, ge=1, le=100, description="Items per page"),
    ):
        self.page = page
        self.page_size = page_size

    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size


# ---------------------------------------------------------------------------
# Current user
# ---------------------------------------------------------------------------
async def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)] = None,
) -> dict[str, Any]:
    """Resolve the authenticated user from a Bearer JWT access token.

    Returns a dict with user claims (id, email, role, ...). Raises
    :class:`AuthenticationError` when no valid token is present.
    """
    if credentials is None:
        raise AuthenticationError(message="Missing authentication token")

    token = credentials.credentials
    try:
        payload = jwt.decode(
            token,
            settings.secret_key,
            algorithms=[settings.jwt_algorithm],
        )
    except JWTError as exc:
        raise AuthenticationError(message="Invalid or expired token") from exc

    if payload.get("type") != "access":
        raise AuthenticationError(message="Invalid token type")

    user_id = payload.get("sub")
    if not user_id:
        raise AuthenticationError(message="Token contains no user subject")

    return {
        "id": user_id,
        "email": payload.get("email"),
        "role": payload.get("role", "customer"),
        "is_active": payload.get("is_active", True),
    }


async def get_current_active_user(
    current_user: Annotated[dict[str, Any], Depends(get_current_user)],
) -> dict[str, Any]:
    """Require an active (non-deactivated) user."""
    if not current_user.get("is_active", True):
        raise PermissionDeniedError(message="Account is deactivated.")
    return current_user


async def get_current_user_optional(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)] = None,
) -> dict[str, Any] | None:
    """Resolve the current user if a token is present, otherwise return None
    (enables guest checkout / guest carts)."""
    if credentials is None:
        return None
    try:
        return await get_current_user(credentials)
    except AuthenticationError:
        return None


# ---------------------------------------------------------------------------
# Role-based access control
# ---------------------------------------------------------------------------
def require_role(*allowed_roles: str):
    """Return a dependency that requires the current user to hold one of the
    given roles (e.g. ``require_role("admin")``)."""

    async def checker(
        current_user: Annotated[dict[str, Any], Depends(get_current_active_user)],
    ) -> dict[str, Any]:
        role = current_user.get("role", "customer")
        if role not in allowed_roles:
            raise PermissionDeniedError(
                message=f"This endpoint requires one of roles: {', '.join(allowed_roles)}."
            )
        return current_user

    return checker


# ---------------------------------------------------------------------------
# Idempotency key (checkout)
# ---------------------------------------------------------------------------
def get_idempotency_key(idempotency_key: Annotated[str | None, Header()] = None) -> str | None:
    return idempotency_key
