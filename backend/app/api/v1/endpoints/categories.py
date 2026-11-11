# Category endpoints.

from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db
from app.db.session import async_session_factory
from app.repositories.implementations.unit_of_work import UnitOfWork
from app.schemas.category import CategoryOut, CategoryCreate
from app.services.category_service import CategoryService

router = APIRouter()


def _category_service(session: AsyncSession = Depends(get_db)) -> CategoryService:
    return CategoryService(UnitOfWork(session))


@router.get("", response_model=List[CategoryOut])
async def list_categories(
    service: CategoryService = Depends(_category_service),
    include_inactive: bool = Query(False),
):
    return await service.list_categories(include_inactive=include_inactive)


@router.get("/{slug}", response_model=CategoryOut)
async def get_category(
    slug: str,
    service: CategoryService = Depends(_category_service),
):
    return await service.get_category_by_slug(slug)
