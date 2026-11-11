"""Coupon repository interface."""

from typing import List, Optional
from uuid import UUID

from pydantic import UUID4

from app.models.coupon import Coupon


class CouponRepository:
    """Focused contract for coupon lookup and usage tracking."""

    async def get(self, id: UUID4) -> Optional[Coupon]:
        ...

    async def get_by_code(self, code: str) -> Optional[Coupon]:
        ...

    async def list(self, *, skip: int = 0, limit: int = 100) -> List[Coupon]:
        ...

    async def add(self, obj: Coupon) -> Coupon:
        ...

    async def update(self, obj: Coupon) -> Coupon:
        ...
