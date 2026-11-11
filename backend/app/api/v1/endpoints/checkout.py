# Checkout endpoint.

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Header, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import (
    get_db,
    get_current_active_user,
    get_current_user_optional,
    get_idempotency_key,
)
from app.db.session import async_session_factory
from app.repositories.implementations.unit_of_work import UnitOfWork
from app.schemas.checkout import CheckoutCreate, OrderOut
from app.services.checkout_service import CheckoutService

router = APIRouter()


def _checkout_service(session: AsyncSession = Depends(get_db)) -> CheckoutService:
    return CheckoutService(UnitOfWork(session))


@router.post("", response_model=OrderOut, status_code=status.HTTP_201_CREATED)
async def create_order(
    payload: CheckoutCreate,
    service: CheckoutService = Depends(_checkout_service),
    current_user: Optional[dict] = Depends(get_current_user_optional),
    idempotency_key: Optional[str] = Depends(get_idempotency_key),
):
    from uuid import UUID as _UUID

    user_id = None
    if current_user:
        user_id = _UUID(current_user["id"])
    # Attach idempotency key if provided.
    if idempotency_key and not payload.idempotency_key:
        payload.idempotency_key = idempotency_key

    order = await service.create_order(checkout=payload, user_id=user_id)
    return order
