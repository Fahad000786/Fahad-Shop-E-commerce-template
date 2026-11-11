# Product catalogue endpoints (public).

from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db
from app.repositories.implementations.unit_of_work import UnitOfWork
from app.schemas.product import ProductOut, ProductDetailOut, ProductListOut
from app.services.product_service import ProductService

router = APIRouter()


def _product_service(session: AsyncSession = Depends(get_db)) -> ProductService:
    return ProductService(UnitOfWork(session))


@router.get("", response_model=ProductListOut)
async def list_products(
    service: ProductService = Depends(_product_service),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    featured: Optional[bool] = Query(None),
    search: Optional[str] = Query(None),
    min_price: Optional[int] = Query(None, ge=0),
    max_price: Optional[int] = Query(None, ge=0),
):
    items, total = await service.list_products(
        skip=(page - 1) * page_size,
        limit=page_size,
        featured=featured,
        search=search,
        min_price=min_price,
        max_price=max_price,
    )
    return ProductListOut(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=(total + page_size - 1) // page_size,
    )


@router.get("/featured", response_model=List[ProductOut])
async def featured_products(
    service: ProductService = Depends(_product_service),
    limit: int = Query(10, ge=1, le=50),
):
    return await service.get_featured(limit=limit)


@router.get("/search", response_model=ProductListOut)
async def search_products(
    service: ProductService = Depends(_product_service),
    q: str = Query(..., min_length=1),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
):
    items, total = await service.list_products(
        skip=(page - 1) * page_size,
        limit=page_size,
        search=q,
    )
    return ProductListOut(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        pages=(total + page_size - 1) // page_size,
    )


@router.get("/{slug}", response_model=ProductDetailOut)
async def get_product(
    slug: str,
    service: ProductService = Depends(_product_service),
):
    return await service.get_product_by_slug(slug)
