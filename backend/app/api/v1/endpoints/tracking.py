# Public order tracking by order number (with email verification).

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db
from app.db.session import async_session_factory
from app.models.user import User
from app.repositories.implementations.unit_of_work import UnitOfWork
from app.schemas.checkout import OrderOut
from app.services.order_service import OrderService

router = APIRouter()


def _order_service(session: AsyncSession = Depends(get_db)) -> OrderService:
    return OrderService(UnitOfWork(session))


@router.get("/{order_number}", response_model=OrderOut)
async def track_order(
    order_number: str,
    email: str = Query(..., description="Email on the order (verification)"),
    service: OrderService = Depends(_order_service),
):
    # Public tracking: order number + matching email. No auth token required,
    # but the email must match the order to avoid leaking other customers' data.
    order = await service.get_order_by_number(order_number, user_id=None)
    if order.guest_email and order.guest_email.lower() != email.lower():
        # For registered orders, compare against the user's email too.
        async with async_session_factory() as session:
            result = await session.execute(
                select(User).where(User.id == order.user_id)
            )
            user = result.scalar_one_or_none()
        if not user or user.email.lower() != email.lower():
            from app.core.exceptions import PermissionDeniedError

            raise PermissionDeniedError(
                message="That email does not match the order on file."
            )
    return order
