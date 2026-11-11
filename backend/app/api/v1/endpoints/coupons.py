# Coupon endpoints.

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_user_optional, get_db
from app.db.session import async_session_factory
from app.repositories.implementations.unit_of_work import UnitOfWork
from app.schemas.coupon import CouponApply, CouponValidateOut
from app.services.coupon_service import CouponService

router = APIRouter()


def _coupon_service(session: AsyncSession = Depends(get_db)) -> CouponService:
    return CouponService(UnitOfWork(session))


@router.post("/validate", response_model=CouponValidateOut)
async def validate_coupon(
    payload: CouponApply,
    service: CouponService = Depends(_coupon_service),
    current_user: Optional[dict] = Depends(get_current_user_optional),
):
    from uuid import UUID as _UUID

    user_id = None
    if current_user:
        user_id = _UUID(current_user["id"])
    return await service.validate_coupon(
        code=payload.code,
        subtotal_minor_units=0,  # subtotal supplied by client at checkout time
        user_id=user_id,
    )
