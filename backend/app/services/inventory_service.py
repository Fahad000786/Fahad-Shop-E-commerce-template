# Inventory business logic: stock movements and low-stock alerts.

from datetime import datetime, timezone
from typing import List, Optional
from pydantic import UUID4

from sqlalchemy import select

from app.core.exceptions import NotFoundError
from app.models.inventory import Inventory
from app.models.product_variant import ProductVariant
from app.repositories.implementations.unit_of_work import UnitOfWork


class InventoryService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def list_movements(
        self, *, variant_id: Optional[UUID4] = None, skip: int = 0, limit: int = 100
    ) -> List[Inventory]:
        async with self.uow:
            stmt = select(Inventory).order_by(Inventory.created_at.desc())
            if variant_id:
                stmt = stmt.where(Inventory.variant_id == variant_id)
            stmt = stmt.offset(skip).limit(limit)
            result = await self.uow.session.execute(stmt)
        return list(result.scalars().all())

    async def adjust_stock(
        self,
        *,
        variant_id: UUID4,
        delta: int,
        reason: str,
        reference_type: Optional[str] = None,
        reference_id: Optional[UUID4] = None,
        created_by: Optional[UUID4] = None,
    ) -> ProductVariant:
        async with self.uow:
            variant = await self.uow.session.get(ProductVariant, variant_id)
            if not variant:
                raise NotFoundError(resource="Variant")
            variant.stock_quantity = max(0, variant.stock_quantity + delta)
            self.uow.session.add(Inventory(
                variant_id=variant_id,
                delta=delta,
                reason=reason,
                reference_type=reference_type,
                reference_id=reference_id,
                created_by=created_by,
                created_at=datetime.now(timezone.utc),
            ))
            await self.uow.commit()
            await self.uow.session.refresh(variant)
        return variant

    async def low_stock_products(self, limit: int = 50) -> List[ProductVariant]:
        async with self.uow:
            result = await self.uow.session.execute(
                select(ProductVariant).where(
                    ProductVariant.stock_quantity <= ProductVariant.low_stock_threshold
                ).limit(limit)
            )
        return list(result.scalars().all())
