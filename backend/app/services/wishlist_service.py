# Wishlist business logic.

from typing import List
from uuid import UUID

from pydantic import UUID4
from sqlalchemy import select

from app.core.exceptions import NotFoundError
from app.models.product import Product
from app.models.wishlist import Wishlist
from app.repositories.implementations.unit_of_work import UnitOfWork


class WishlistService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def list_wishlist(self, user_id: UUID4) -> List[Product]:
        async with self.uow:
            items = await self.uow.session.execute(
                select(Wishlist).where(Wishlist.user_id == user_id)
            )
            wishlist_items = list(items.scalars().all())
            product_ids = [wi.product_id for wi in wishlist_items]
            if not product_ids:
                return []
            products = await self.uow.session.execute(
                select(Product).where(Product.id.in_(product_ids))
            )
        return list(products.scalars().all())

    async def toggle(self, user_id: UUID4, product_id: UUID4) -> bool:
        # Add or remove a product from the wishlist. Returns True if added.
        async with self.uow:
            existing = await self.uow.session.execute(
                select(Wishlist).where(
                    Wishlist.user_id == user_id, Wishlist.product_id == product_id
                )
            )
            item = existing.scalar_one_or_none()
            if item:
                await self.uow.session.delete(item)
                await self.uow.commit()
                return False
            self.uow.session.add(Wishlist(user_id=user_id, product_id=product_id))
            await self.uow.commit()
            return True

    async def is_wishlisted(self, user_id: UUID4, product_id: UUID4) -> bool:
        async with self.uow:
            result = await self.uow.session.execute(
                select(Wishlist).where(
                    Wishlist.user_id == user_id, Wishlist.product_id == product_id
                )
            )
        return result.scalar_one_or_none() is not None
