"""Product repository interface."""

from typing import List, Optional
from uuid import UUID

from pydantic import UUID4

from app.models.product import Product


class ProductRepository:
    """Focused contract for product catalogue queries."""

    async def get(self, id: UUID4) -> Optional[Product]:
        ...

    async def get_by_slug(self, slug: str) -> Optional[Product]:
        ...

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
        ...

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
        ...

    async def add(self, obj: Product) -> Product:
        ...

    async def update(self, obj: Product) -> Product:
        ...

    async def delete(self, id: UUID4) -> bool:
        ...
