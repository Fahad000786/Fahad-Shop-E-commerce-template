"""
Centralized application exceptions for Fahad Shop.

Every domain/infrastructure error that should become an HTTP response extends
:class:`AppException`. Exception handlers in ``app.main`` map them to
consistent JSON error bodies.
"""

from typing import Any, Optional

from fastapi import HTTPException


class AppException(HTTPException):
    """Base application exception.

    Attributes:
        status_code: HTTP status code.
        code: stable machine-readable error code (e.g. ``auth.invalid_credentials``).
        message: human-readable message.
        details: optional structured details.
    """

    def __init__(
        self,
        *,
        status_code: int,
        code: str,
        message: str,
        details: Optional[dict[str, Any]] = None,
        headers: Optional[dict[str, str]] = None,
    ) -> None:
        self.code = code
        self.message = message
        self.details = details or {}
        super().__init__(status_code=status_code, detail=message, headers=headers)


# ---------------------------------------------------------------------------
# Authentication / authorization
# ---------------------------------------------------------------------------
class AuthenticationError(AppException):
    def __init__(self, message: str = "Authentication failed", details: Optional[dict[str, Any]] = None):
        super().__init__(
            status_code=401,
            code="auth.authentication_failed",
            message=message,
            details=details,
            headers={"WWW-Authenticate": "Bearer"},
        )


class InvalidCredentialsError(AppException):
    def __init__(self):
        super().__init__(
            status_code=401,
            code="auth.invalid_credentials",
            message="Incorrect email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )


class TokenExpiredError(AppException):
    def __init__(self):
        super().__init__(
            status_code=401,
            code="auth.token_expired",
            message="The token has expired.",
            headers={"WWW-Authenticate": "Bearer"},
        )


class PermissionDeniedError(AppException):
    def __init__(self, message: str = "You do not have permission to perform this action."):
        super().__init__(
            status_code=403,
            code="auth.permission_denied",
            message=message,
        )


# ---------------------------------------------------------------------------
# Validation / not found / conflict
# ---------------------------------------------------------------------------
class ValidationError(AppException):
    def __init__(self, message: str, details: Optional[dict[str, Any]] = None):
        super().__init__(
            status_code=400,
            code="validation.error",
            message=message,
            details=details,
        )


class NotFoundError(AppException):
    def __init__(self, resource: str = "Resource", details: Optional[dict[str, Any]] = None):
        super().__init__(
            status_code=404,
            code="not_found",
            message=f"{resource} not found.",
            details=details,
        )


class AlreadyExistsError(AppException):
    def __init__(self, resource: str = "Resource", details: Optional[dict[str, Any]] = None):
        super().__init__(
            status_code=409,
            code="already_exists",
            message=f"{resource} already exists.",
            details=details,
        )


# ---------------------------------------------------------------------------
# Business domain
# ---------------------------------------------------------------------------
class InsufficientStockError(AppException):
    def __init__(self, product: str, available: int, requested: int):
        super().__init__(
            status_code=409,
            code="inventory.insufficient_stock",
            message=(
                f"Not enough stock for '{product}'. "
                f"Available: {available}, requested: {requested}."
            ),
            details={"product": product, "available": available, "requested": requested},
        )


class CouponError(AppException):
    def __init__(self, message: str):
        super().__init__(
            status_code=400,
            code="coupon.invalid",
            message=message,
        )


class PaymentError(AppException):
    def __init__(self, message: str):
        super().__init__(
            status_code=400,
            code="payment.error",
            message=message,
        )


class OrderError(AppException):
    def __init__(self, message: str):
        super().__init__(
            status_code=400,
            code="order.error",
            message=message,
        )
