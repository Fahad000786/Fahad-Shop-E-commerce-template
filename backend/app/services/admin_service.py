# Admin dashboard business logic. RBAC: only admin/staff roles may call these.

from datetime import datetime, timezone, timedelta
from typing import List, Optional
from pydantic import UUID4

from sqlalchemy import select, func

from app.core.exceptions import NotFoundError, PermissionDeniedError
from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.product import Product
from app.models.product_variant import ProductVariant
from app.models.user import User
from app.repositories.implementations.unit_of_work import UnitOfWork


class AdminService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    @staticmethod
    def require_admin(user: dict) -> None:
        if user.get("role") not in ("admin", "staff"):
            raise PermissionDeniedError(message="Admin access required.")

    async def dashboard_stats(self) -> dict:
        async with self.uow:
            total_revenue = await self.uow.session.execute(
                select(func.coalesce(func.sum(Order.grand_total_minor_units), 0))
            )
            total_orders = await self.uow.session.execute(select(func.count(Order.id)))
            total_customers = await self.uow.session.execute(
                select(func.count(User.id)).where(User.role == "customer")
            )
            total_products = await self.uow.session.execute(select(func.count(Product.id)))
            pending_orders = await self.uow.session.execute(
                select(func.count(Order.id)).where(Order.status == "pending")
            )
            low_stock = await self.uow.session.execute(
                select(func.count(ProductVariant.id)).where(
                    ProductVariant.stock_quantity <= ProductVariant.low_stock_threshold
                )
            )
            avg_result = await self.uow.session.execute(
                select(func.avg(Order.grand_total_minor_units))
            )
        return {
            "total_revenue_minor_units": int(total_revenue.scalar_one()),
            "total_orders": int(total_orders.scalar_one()),
            "total_customers": int(total_customers.scalar_one()),
            "total_products": int(total_products.scalar_one()),
            "average_order_value_minor_units": int(avg_result.scalar_one() or 0),
            "pending_orders": int(pending_orders.scalar_one()),
            "low_stock_products": int(low_stock.scalar_one()),
        }

    async def list_orders(
        self, *, skip: int = 0, limit: int = 100, status: Optional[str] = None
    ) -> List[Order]:
        async with self.uow:
            stmt = select(Order).order_by(Order.created_at.desc())
            if status:
                stmt = stmt.where(Order.status == status)
            stmt = stmt.offset(skip).limit(limit)
            result = await self.uow.session.execute(stmt)
        return list(result.scalars().all())

    async def get_order_detail(self, order_id: UUID4) -> Order:
        async with self.uow:
            order = await self.uow.session.get(Order, order_id)
        if not order:
            raise NotFoundError(resource="Order")
        return order

    async def list_customers(self, *, skip: int = 0, limit: int = 100) -> List[User]:
        async with self.uow:
            result = await self.uow.session.execute(
                select(User)
                .where(User.role == "customer")
                .offset(skip)
                .limit(limit)
            )
        return list(result.scalars().all())

    async def set_customer_status(self, user_id: UUID4, is_active: bool) -> User:
        async with self.uow:
            user = await self.uow.session.get(User, user_id)
            if not user:
                raise NotFoundError(resource="User")
            user.is_active = is_active
            await self.uow.commit()
            await self.uow.session.refresh(user)
        return user
