# Review endpoints.

from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db, get_current_active_user
from app.repositories.implementations.unit_of_work import UnitOfWork
from app.schemas.review import ReviewCreate, ReviewOut
from app.services.review_service import ReviewService

router = APIRouter()


def _review_service(session: AsyncSession = Depends(get_db)) -> ReviewService:
    return ReviewService(UnitOfWork(session))


@router.get("/products/{product_id}", response_model=List[ReviewOut])
async def list_reviews(
    product_id: UUID,
    service: ReviewService = Depends(_review_service),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
):
    return await service.list_reviews(product_id, skip=skip, limit=limit)


@router.post("", response_model=ReviewOut, status_code=201)
async def create_review(
    payload: ReviewCreate,
    service: ReviewService = Depends(_review_service),
    current_user: dict = Depends(get_current_active_user),
):
    from uuid import UUID as _UUID
    return await service.create_review(
        product_id=_UUID(payload.product_id),
        user_id=_UUID(current_user["id"]),
        rating=payload.rating,
        title=payload.title,
        body=payload.body,
    )
