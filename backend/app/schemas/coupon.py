# Coupon schemas.

import uuid
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


class CouponBase(BaseModel):
    code: str = Field(min_length=1, max_length=50)
    type: str = Field(min_length=1, max_length=30)  # percentage | fixed | free_shipping
    value_minor_units: int = Field(ge=0)
    min_order_amount_minor_units: Optional[int] = Field(default=None, ge=0)
    max_discount_minor_units: Optional[int] = Field(default=None, ge=0)
    usage_limit: Optional[int] = Field(default=None, ge=0)
    per_user_limit: Optional[int] = Field(default=None, ge=0)
    starts_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    is_active: bool = True


class CouponCreate(CouponBase):
    pass


class CouponUpdate(BaseModel):
    type: Optional[str] = Field(default=None, min_length=1, max_length=30)
    value_minor_units: Optional[int] = Field(default=None, ge=0)
    min_order_amount_minor_units: Optional[int] = Field(default=None, ge=0)
    max_discount_minor_units: Optional[int] = Field(default=None, ge=0)
    usage_limit: Optional[int] = Field(default=None, ge=0)
    per_user_limit: Optional[int] = Field(default=None, ge=0)
    starts_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    is_active: Optional[bool] = None


class CouponOut(CouponBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    used_count: int


class CouponApply(BaseModel):
    code: str = Field(min_length=1)


class CouponValidateOut(BaseModel):
    code: str
    type: str
    value_minor_units: int
    min_order_amount_minor_units: Optional[int]
    max_discount_minor_units: Optional[int]
    discount_minor_units: int
