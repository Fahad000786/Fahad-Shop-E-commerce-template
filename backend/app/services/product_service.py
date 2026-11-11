"""
Product catalogue business logic.

Reads are public; pricing and stock are resolved server-side so the client
never influences monetary values.
"""

from typing import List, Optional
from uuid import UUID

from pydantic import UUID4

from app.core.exceptions import NotFoundError
from app.models.product import Product
from app.models.product_variant import ProductVariant
from app.repositories.implementations.unit_of_work import UnitOfWork


class ProductService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def list_products(
        self,
        *,
        skip: int = 0,
        limit: int = 20,
        category_id: Optional[UUID] = None,
        featured: Optional[bool] = None,
        search: Optional[str] = None,
        min_price: Optional[int] = None,
        max_price: Optional[int] = None,
    ) -> tuple[List[Product], int]:
        async with self.uow:
            items = await self.uow.products.list(
                skip=skip,
                limit=limit,
                category_id=category_id,
                featured=featured,
                search=search,
                min_price=min_price,
                max_price=max_price,
            )
            total = await self.uow.products.count(
                category_id=category_id,
                featured=featured,
                search=search,
                min_price=min_price,
                max_price=max_price,
            )
        return items, total

    async def get_product(self, product_id: UUID4) -> Product:
        async with self.uow:
            product = await self.uow.products.get(product_id)
        if not product:
            raise NotFoundError(resource="Product")
        return product

    async def get_product_by_slug(self, slug: str) -> Product:
        async with self.uow:
            product = await self.uow.products.get_by_slug(slug)
        if not product:
            raise NotFoundError(resource="Product")
        return product

    async def get_featured(self, *, limit: int = 10) -> List[Product]:
        async with self.uow:
            items = await self.uow.products.list(
                skip=0, limit=limit, featured=True
            )
        return items

    async def get_variant_price(self, variant: ProductVariant, product: Product) -> int:
        """Resolve the effective price for a variant (server-side, authoritative)."""
        return product.base_price_minor_units + variant.price_adjustment_minor_units
