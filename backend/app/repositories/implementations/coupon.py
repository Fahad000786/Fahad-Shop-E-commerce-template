"""SQLAlchemy coupon repository implementation."""

from typing import List, Optional
from uuid import UUID

from pydantic import UUID4
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.coupon import Coupon
from app.repositories.interfaces.coupon import CouponRepository


class SqlAlchemyCouponRepository(CouponRepository):
    def __init__(self, session: AsyncSession):
        self.session = session

    async def get(self, id: UUID4) -> Optional[Coupon]:
        result = await self.session.execute(
            select(Coupon).where(Coupon.id == id)
        )
        return result.scalar_one_or_none()

    async def get_by_code(self, code: str) -> Optional[Coupon]:
        result = await self.session.execute(
            select(Coupon).where(Coupon.code == code)
        )
        return result.scalar_one_or_none()

    async def list(self, *, skip: int = 0, limit: int = 100) -> List[Coupon]:
        result = await self.session.execute(
            select(Coupon).offset(skip).limit(limit)
        )
        return list(result.scalars().all())

    async def add(self, obj: Coupon) -> Coupon:
        self.session.add(obj)
        await self.session.flush()
        await self.session.refresh(obj)
        return obj

    async def update(self, obj: Coupon) -> Coupon:
        await self.session.flush()
        await self.session.refresh(obj)
        return obj
