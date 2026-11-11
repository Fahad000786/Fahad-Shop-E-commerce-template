"""SQLAlchemy cart repository implementation."""

from typing import List, Optional
from uuid import UUID

from pydantic import UUID4
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.cart import Cart
from app.repositories.interfaces.cart import CartRepository


class SqlAlchemyCartRepository(CartRepository):
    def __init__(self, session: AsyncSession):
        self.session = session

    async def get(self, id: UUID4) -> Optional[Cart]:
        result = await self.session.execute(
            select(Cart).where(Cart.id == id)
        )
        return result.scalar_one_or_none()

    async def get_by_user(self, user_id: UUID4) -> Optional[Cart]:
        result = await self.session.execute(
            select(Cart).where(Cart.user_id == user_id)
        )
        return result.scalar_one_or_none()

    async def get_by_session(self, session_id: str) -> Optional[Cart]:
        result = await self.session.execute(
            select(Cart).where(Cart.session_id == session_id)
        )
        return result.scalar_one_or_none()

    async def add(self, obj: Cart) -> Cart:
        self.session.add(obj)
        await self.session.flush()
        await self.session.refresh(obj)
        return obj

    async def update(self, obj: Cart) -> Cart:
        await self.session.flush()
        await self.session.refresh(obj)
        return obj

    async def delete(self, id: UUID4) -> bool:
        obj = await self.get(id)
        if obj is None:
            return False
        await self.session.delete(obj)
        await self.session.flush()
        return True
