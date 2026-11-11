# Order business logic (status transitions, tracking, admin operations).

from datetime import datetime, timezone
from typing import List, Optional
from pydantic import UUID4

from sqlalchemy import select, func

from app.core.exceptions import NotFoundError, OrderError, PermissionDeniedError
from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.product_variant import ProductVariant
from app.repositories.implementations.unit_of_work import UnitOfWork


ALLOWED_TRANSITIONS = {
    "pending": {"confirmed", "cancelled"},
    "confirmed": {"processing", "cancelled"},
    "processing": {"shipped", "cancelled"},
    "shipped": {"delivered", "cancelled", "returned"},
    "delivered": {"returned"},
    "cancelled": set(),
    "returned": set(),
}


class OrderService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def get_order(self, order_id: UUID4, user_id: Optional[UUID4] = None) -> Order:
        async with self.uow:
            order = await self.uow.session.get(Order, order_id)
        if not order:
            raise NotFoundError(resource="Order")
        if user_id is not None and order.user_id != user_id:
            raise PermissionDeniedError(message="You can only view your own orders.")
        return order

    async def get_order_by_number(self, order_number: str, user_id: Optional[UUID4] = None) -> Order:
        async with self.uow:
            result = await self.uow.session.execute(
                select(Order).where(Order.order_number == order_number)
            )
            order = result.scalar_one_or_none()
        if not order:
            raise NotFoundError(resource="Order")
        if user_id is not None and order.user_id != user_id:
            raise PermissionDeniedError(message="You can only view your own orders.")
        return order

    async def list_orders_for_user(
        self, user_id: UUID4, *, skip: int = 0, limit: int = 20
    ) -> List[Order]:
        async with self.uow:
            result = await self.uow.session.execute(
                select(Order)
                .where(Order.user_id == user_id)
                .order_by(Order.created_at.desc())
                .offset(skip)
                .limit(limit)
            )
        return list(result.scalars().all())

    async def list_all_orders(
        self, *, skip: int = 0, limit: int = 100, status: Optional[str] = None
    ) -> List[Order]:
        async with self.uow:
            stmt = select(Order).order_by(Order.created_at.desc())
            if status:
                stmt = stmt.where(Order.status == status)
            stmt = stmt.offset(skip).limit(limit)
            result = await self.uow.session.execute(stmt)
        return list(result.scalars().all())

    async def count_all_orders(self, *, status: Optional[str] = None) -> int:
        async with self.uow:
            stmt = select(func.count(Order.id))
            if status:
                stmt = stmt.where(Order.status == status)
            result = await self.uow.session.execute(stmt)
        return int(result.scalar_one())

    async def update_order_status(
        self,
        order_id: UUID4,
        new_status: str,
        *,
        changed_by: Optional[UUID4] = None,
        note: Optional[str] = None,
    ) -> Order:
        async with self.uow:
            order = await self.uow.session.get(Order, order_id)
            if not order:
                raise NotFoundError(resource="Order")
            current = order.status
            allowed = ALLOWED_TRANSITIONS.get(current, set())
            if new_status not in allowed:
                raise OrderError(
                    message=f"Cannot transition order from '{current}' to '{new_status}'."
                )
            order.status = new_status
            if new_status == "cancelled":
                order.cancelled_at = datetime.now(timezone.utc)
                # Restore stock
                await self._restore_stock(order)
            if new_status == "delivered":
                order.payment_status = "paid"
            self.uow.session.add(order)
            await self.uow.commit()
            await self.uow.session.refresh(order)
        return order

    async def update_tracking(
        self,
        order_id: UUID4,
        *,
        tracking_number: Optional[str] = None,
        courier: Optional[str] = None,
    ) -> Order:
        async with self.uow:
            order = await self.uow.session.get(Order, order_id)
            if not order:
                raise NotFoundError(resource="Order")
            if tracking_number is not None:
                order.tracking_number = tracking_number
            if courier is not None:
                order.courier = courier
            self.uow.session.add(order)
            await self.uow.commit()
            await self.uow.session.refresh(order)
        return order

    async def _restore_stock(self, order: Order) -> None:
        # Return cancelled order stock to variants (simple implementation).
        result = await self.uow.session.execute(
            select(OrderItem).where(OrderItem.order_id == order.id)
        )
        for item in result.scalars().all():
            if item.variant_id:
                variant = await self.uow.session.get(ProductVariant, item.variant_id)
                if variant:
                    variant.stock_quantity += item.quantity
                    self.uow.session.add(variant)
