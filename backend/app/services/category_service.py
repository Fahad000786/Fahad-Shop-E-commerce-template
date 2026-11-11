"""Category business logic."""

from typing import List, Optional
from uuid import UUID

from pydantic import UUID4
from sqlalchemy import select

from app.core.exceptions import NotFoundError
from app.models.category import Category
from app.repositories.implementations.unit_of_work import UnitOfWork


class CategoryService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def list_categories(self, *, include_inactive: bool = False) -> List[Category]:
        async with self.uow:
            items = await self.uow.session.execute(
                select(Category).order_by(Category.name)
            )
            categories = list(items.scalars().all())
        if not include_inactive:
            categories = [c for c in categories if c.is_active]
        return categories

    async def get_category(self, category_id: UUID4) -> Category:
        async with self.uow:
            category = await self.uow.session.get(Category, category_id)
        if not category:
            raise NotFoundError(resource="Category")
        return category

    async def get_category_by_slug(self, slug: str) -> Category:
        async with self.uow:
            result = await self.uow.session.execute(
                select(Category).where(Category.slug == slug)
            )
            category = result.scalar_one_or_none()
        if not category:
            raise NotFoundError(resource="Category")
        return category
