# Shopping cart endpoints.

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Header, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db, get_current_active_user, get_current_user_optional
from app.db.session import async_session_factory
from app.repositories.implementations.unit_of_work import UnitOfWork
from app.schemas.cart import CartItemIn, CartOut
from app.services.cart_service import CartService

router = APIRouter()


def _cart_service(session: AsyncSession = Depends(get_db)) -> CartService:
    return CartService(UnitOfWork(session))


async def _resolve_cart(
    service: CartService,
    current_user: Optional[dict],
    session_id: Optional[str],
):
    user_id = None
    if current_user:
        from uuid import UUID
        user_id = UUID(current_user["id"])
    return await service.get_or_create_cart(user_id=user_id, session_id=session_id)


@router.get("", response_model=CartOut)
async def get_cart(
    service: CartService = Depends(_cart_service),
    current_user: Optional[dict] = Depends(get_current_user_optional),
    session_id: Optional[str] = Header(default=None, alias="x-session-id"),
):
    cart = await _resolve_cart(service, current_user, session_id)
    return cart


@router.post("/items", response_model=CartOut)
async def add_to_cart(
    payload: CartItemIn,
    service: CartService = Depends(_cart_service),
    current_user: Optional[dict] = Depends(get_current_user_optional),
    session_id: Optional[str] = Header(default=None, alias="x-session-id"),
):
    from uuid import UUID

    cart = await _resolve_cart(service, current_user, session_id)
    cart = await service.add_item(
        cart=cart, variant_id=payload.variant_id, quantity=payload.quantity
    )
    return cart


@router.put("/items/{variant_id}", response_model=CartOut)
async def update_quantity(
    variant_id: UUID,
    quantity: int,
    service: CartService = Depends(_cart_service),
    current_user: Optional[dict] = Depends(get_current_user_optional),
    session_id: Optional[str] = Header(default=None, alias="x-session-id"),
):
    from uuid import UUID as _UUID

    cart = await _resolve_cart(service, current_user, session_id)
    cart = await service.update_quantity(
        cart=cart, variant_id=_UUID(str(variant_id)), quantity=quantity
    )
    return cart


@router.delete("/items/{variant_id}", response_model=CartOut)
async def remove_from_cart(
    variant_id: UUID,
    service: CartService = Depends(_cart_service),
    current_user: Optional[dict] = Depends(get_current_user_optional),
    session_id: Optional[str] = Header(default=None, alias="x-session-id"),
):
    from uuid import UUID as _UUID

    cart = await _resolve_cart(service, current_user, session_id)
    cart = await service.remove_item(cart=cart, variant_id=_UUID(str(variant_id)))
    return cart


@router.delete("", response_model=CartOut)
async def clear_cart(
    service: CartService = Depends(_cart_service),
    current_user: Optional[dict] = Depends(get_current_user_optional),
    session_id: Optional[str] = Header(default=None, alias="x-session-id"),
):
    cart = await _resolve_cart(service, current_user, session_id)
    cart = await service.clear_cart(cart=cart)
    return cart
