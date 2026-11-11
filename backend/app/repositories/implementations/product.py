"""SQLAlchemy product repository implementation."""

from typing import List, Optional
from uuid import UUID

from pydantic import UUID4
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.base import BaseModel
from app.models.category import Category
from app.models.product import Product
from app.repositories.interfaces.product import ProductRepository


class SqlAlchemyProductRepository(ProductRepository):
    def __init__(self, session: AsyncSession):
        self.session = session

    async def get(self, id: UUID4) -> Optional[Product]:
        result = await self.session.execute(
            select(Product).where(Product.id == id)
        )
        return result.scalar_one_or_none()

    async def get_by_slug(self, slug: str) -> Optional[Product]:
        result = await self.session.execute(
            select(Product).where(Product.slug == slug)
        )
        return result.scalar_one_or_none()

    async def list(
        self,
        *,
        skip: int = 0,
        limit: int = 20,
        category_id: Optional[UUID] = None,
        featured: Optional[bool] = None,
        search: Optional[str] = None,
        min_price: Optional[int] = None,
        max_price: Optional[int] = None,
        status: str = "active",
    ) -> List[Product]:
        stmt = select(Product).join(Category, Product.category_id == Category.id).where(
            Product.status == status,
            Category.is_active == True,  # noqa: E712
        )
        if category_id:
            stmt = stmt.where(Product.category_id == category_id)
        if featured is not None:
            stmt = stmt.where(Product.featured == featured)
        if search:
            like = f"%{search}%"
            stmt = stmt.where(
                Product.name.ilike(like)
                | Product.brand.ilike(like)
                | Product.slug.ilike(like)
            )
        if min_price is not None:
            stmt = stmt.where(Product.base_price_minor_units >= min_price)
        if max_price is not None:
            stmt = stmt.where(Product.base_price_minor_units <= max_price)
        stmt = stmt.offset(skip).limit(limit).order_by(Product.created_at.desc())
        result = await self.session.execute(stmt)
        return list(result.scalars().all())

    async def count(
        self,
        *,
        category_id: Optional[UUID] = None,
        featured: Optional[bool] = None,
        search: Optional[str] = None,
        min_price: Optional[int] = None,
        max_price: Optional[int] = None,
        status: str = "active",
    ) -> int:
        stmt = select(func.count(Product.id)).join(
            Category, Product.category_id == Category.id
        ).where(
            Product.status == status,
            Category.is_active == True,  # noqa: E712
        )
        if category_id:
            stmt = stmt.where(Product.category_id == category_id)
        if featured is not None:
            stmt = stmt.where(Product.featured == featured)
        if search:
            like = f"%{search}%"
            stmt = stmt.where(
                Product.name.ilike(like)
                | Product.brand.ilike(like)
                | Product.slug.ilike(like)
            )
        if min_price is not None:
            stmt = stmt.where(Product.base_price_minor_units >= min_price)
        if max_price is not None:
            stmt = stmt.where(Product.base_price_minor_units <= max_price)
        result = await self.session.execute(stmt)
        return int(result.scalar_one())

    async def add(self, obj: Product) -> Product:
        self.session.add(obj)
        await self.session.flush()
        await self.session.refresh(obj)
        return obj

    async def update(self, obj: Product) -> Product:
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
