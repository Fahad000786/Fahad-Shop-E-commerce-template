# Order endpoints.

from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db, get_current_active_user
from app.db.session import async_session_factory
from app.repositories.implementations.unit_of_work import UnitOfWork
from app.schemas.checkout import OrderOut
from app.services.order_service import OrderService

router = APIRouter()


def _order_service(session: AsyncSession = Depends(get_db)) -> OrderService:
    return OrderService(UnitOfWork(session))


@router.get("", response_model=List[OrderOut])
async def list_my_orders(
    service: OrderService = Depends(_order_service),
    current_user: dict = Depends(get_current_active_user),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
):
    return await service.list_orders_for_user(UUID(current_user["id"]), skip=skip, limit=limit)


@router.get("/{order_id}", response_model=OrderOut)
async def get_my_order(
    order_id: UUID,
    service: OrderService = Depends(_order_service),
    current_user: dict = Depends(get_current_active_user),
):
    return await service.get_order(order_id, user_id=UUID(current_user["id"]))
