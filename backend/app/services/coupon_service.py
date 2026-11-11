# Coupon business logic: validation, application, usage tracking.

from datetime import datetime, timezone
from typing import List, Optional
from pydantic import UUID4

from sqlalchemy import select

from app.core.exceptions import AlreadyExistsError, CouponError, NotFoundError
from app.models.coupon import Coupon, CouponRedemption
from app.repositories.implementations.unit_of_work import UnitOfWork


class CouponService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def list_coupons(self, *, skip: int = 0, limit: int = 100) -> List[Coupon]:
        async with self.uow:
            result = await self.uow.session.execute(
                select(Coupon).offset(skip).limit(limit)
            )
        return list(result.scalars().all())

    async def get_coupon(self, coupon_id: UUID4) -> Coupon:
        async with self.uow:
            coupon = await self.uow.session.get(Coupon, coupon_id)
        if not coupon:
            raise NotFoundError(resource="Coupon")
        return coupon

    async def get_coupon_by_code(self, code: str) -> Coupon:
        async with self.uow:
            result = await self.uow.session.execute(
                select(Coupon).where(Coupon.code == code.strip().upper())
            )
            coupon = result.scalar_one_or_none()
        if not coupon:
            raise NotFoundError(resource="Coupon")
        return coupon

    async def create_coupon(self, data) -> Coupon:
        async with self.uow:
            existing = await self.uow.session.execute(
                select(Coupon).where(Coupon.code == data.code.strip().upper())
            )
            if existing.scalar_one_or_none():
                raise AlreadyExistsError(resource="Coupon with this code")
            coupon = Coupon(
                code=data.code.strip().upper(),
                type=data.type,
                value_minor_units=data.value_minor_units,
                min_order_amount_minor_units=data.min_order_amount_minor_units,
                max_discount_minor_units=data.max_discount_minor_units,
                usage_limit=data.usage_limit,
                per_user_limit=data.per_user_limit,
                starts_at=data.starts_at,
                expires_at=data.expires_at,
                is_active=data.is_active,
            )
            self.uow.session.add(coupon)
            await self.uow.commit()
            await self.uow.session.refresh(coupon)
        return coupon

    async def update_coupon(self, coupon_id: UUID4, data) -> Coupon:
        async with self.uow:
            coupon = await self.uow.session.get(Coupon, coupon_id)
            if not coupon:
                raise NotFoundError(resource="Coupon")
            for field in [
                "type", "value_minor_units", "min_order_amount_minor_units",
                "max_discount_minor_units", "usage_limit", "per_user_limit",
                "starts_at", "expires_at", "is_active",
            ]:
                if hasattr(data, field) and getattr(data, field) is not None:
                    setattr(coupon, field, getattr(data, field))
            await self.uow.commit()
            await self.uow.session.refresh(coupon)
        return coupon

    async def validate_coupon(
        self,
        *,
        code: str,
        subtotal_minor_units: int,
        user_id: Optional[UUID4] = None,
    ) -> dict:
        """Validate a coupon against a cart subtotal. Returns the discount amount."""
        async with self.uow:
            result = await self.uow.session.execute(
                select(Coupon).where(Coupon.code == code.strip().upper())
            )
            coupon = result.scalar_one_or_none()
        if not coupon:
            raise CouponError(message="Invalid coupon code.")
        if not coupon.is_active:
            raise CouponError(message="This coupon is not active.")
        now = datetime.now(timezone.utc)
        if coupon.starts_at and now < coupon.starts_at:
            raise CouponError(message="This coupon is not yet active.")
        if coupon.expires_at and now > coupon.expires_at:
            raise CouponError(message="This coupon has expired.")
        if coupon.per_user_limit and user_id:
            used = await self.uow.session.execute(
                select(CouponRedemption).where(
                    CouponRedemption.coupon_id == coupon.id,
                    CouponRedemption.user_id == user_id,
                )
            )
            if len(list(used.scalars().all())) >= coupon.per_user_limit:
                raise CouponError(message="You have reached the usage limit for this coupon.")
        if coupon.usage_limit and coupon.used_count >= coupon.usage_limit:
            raise CouponError(message="This coupon has reached its usage limit.")

        discount = self._compute_discount(coupon, subtotal_minor_units)
        return {
            "code": coupon.code,
            "type": coupon.type,
            "value_minor_units": coupon.value_minor_units,
            "min_order_amount_minor_units": coupon.min_order_amount_minor_units,
            "max_discount_minor_units": coupon.max_discount_minor_units,
            "discount_minor_units": discount,
        }

    @staticmethod
    def _compute_discount(coupon: Coupon, subtotal: int) -> int:
        if coupon.type == "percentage":
            discount = (subtotal * coupon.value_minor_units) // 100
            if coupon.max_discount_minor_units is not None:
                discount = min(discount, coupon.max_discount_minor_units)
            return discount
        if coupon.type == "fixed":
            return min(coupon.value_minor_units, subtotal)
        if coupon.type == "free_shipping":
            return 0
        return 0
