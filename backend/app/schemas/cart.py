# Cart schemas.
# All amounts are minor units (integers). The server recalculates prices;
# client-submitted totals are never trusted.

import uuid
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


class CartItemIn(BaseModel):
    variant_id: uuid.UUID
    quantity: int = Field(ge=1, le=100)


class CartItemOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    variant_id: uuid.UUID
    variant_name: str
    product_id: uuid.UUID
    product_name: str
    product_slug: str
    image_url: Optional[str]
    unit_price_minor_units: int
    quantity: int
    line_total_minor_units: int


class CartOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: Optional[uuid.UUID]
    items: List[CartItemOut] = []
    item_count: int
    subtotal_minor_units: int
