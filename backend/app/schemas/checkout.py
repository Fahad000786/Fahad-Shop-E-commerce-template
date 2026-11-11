# Checkout and order creation schemas.

import uuid
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.address import AddressCreate


class CheckoutItemIn(BaseModel):
    variant_id: uuid.UUID
    quantity: int = Field(ge=1, le=100)


class CheckoutCreate(BaseModel):
    items: List[CheckoutItemIn] = Field(min_length=1)
    shipping_address: AddressCreate
    shipping_method: str = "standard"
    payment_method: str = "cod"  # cod | card | wallet | bank
    coupon_code: Optional[str] = None
    idempotency_key: Optional[str] = None


class OrderItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    product_id: Optional[uuid.UUID]
    variant_id: Optional[uuid.UUID]
    product_name: str
    variant_name: Optional[str]
    sku: Optional[str]
    image_url: Optional[str]
    unit_price_minor_units: int
    quantity: int
    line_total_minor_units: int


class OrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    number: str
    status: str
    payment_status: str
    subtotal_minor_units: int
    discount_minor_units: int
    shipping_minor_units: int
    tax_minor_units: int
    grand_total_minor_units: int
    currency: str
    payment_method: str
    payment_label: Optional[str]
    coupon_code: Optional[str]
    tracking_number: Optional[str]
    estimated_delivery: Optional[str]
    items: List[OrderItemOut] = []
    shipping_address_snapshot: dict
    created_at: datetime
    updated_at: datetime
