# Wishlist endpoints.

from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db, get_current_active_user
from app.db.session import async_session_factory
from app.repositories.implementations.unit_of_work import UnitOfWork
from app.schemas.product import ProductOut
from app.services.wishlist_service import WishlistService

router = APIRouter()


def _wishlist_service(session: AsyncSession = Depends(get_db)) -> WishlistService:
    return WishlistService(UnitOfWork(session))


@router.get("", response_model=List[ProductOut])
async def list_wishlist(
    service: WishlistService = Depends(_wishlist_service),
    current_user: dict = Depends(get_current_active_user),
):
    return await service.list_wishlist(UUID(current_user["id"]))


@router.post("/{product_id}", status_code=200)
async def toggle_wishlist(
    product_id: UUID,
    service: WishlistService = Depends(_wishlist_service),
    current_user: dict = Depends(get_current_active_user),
):
    added = await service.toggle(UUID(current_user["id"]), product_id)
    return {"added": added, "product_id": str(product_id)}
