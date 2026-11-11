# Product schemas.
# All monetary amounts are minor currency units (paisa for PKR) as integers -
# never floats.

import uuid
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


class VariantOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    sku: str
    price_adjustment_minor_units: int
    stock_quantity: int
    reserved_quantity: int
    available_stock: int
    low_stock_threshold: int
    is_active: bool


class ProductBase(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    slug: str = Field(min_length=1, max_length=220)
    description: str
    short_description: Optional[str] = None
    sku: Optional[str] = Field(default=None, max_length=100)
    brand: Optional[str] = Field(default=None, max_length=100)
    base_price_minor_units: int = Field(ge=0)
    compare_at_price_minor_units: Optional[int] = Field(default=None, ge=0)
    images: List[str] = []
    specifications: Optional[dict] = None
    status: str = "active"
    featured: bool = False


class ProductCreate(ProductBase):
    category_id: uuid.UUID


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    slug: Optional[str] = Field(default=None, min_length=1, max_length=220)
    description: Optional[str] = None
    short_description: Optional[str] = None
    sku: Optional[str] = Field(default=None, max_length=100)
    brand: Optional[str] = Field(default=None, max_length=100)
    base_price_minor_units: Optional[int] = Field(default=None, ge=0)
    compare_at_price_minor_units: Optional[int] = Field(default=None, ge=0)
    images: Optional[List[str]] = None
    specifications: Optional[dict] = None
    status: Optional[str] = None
    featured: Optional[bool] = None


class ProductOut(ProductBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    category_id: uuid.UUID
    variants: List[VariantOut] = []
    avg_rating: Optional[float] = None
    review_count: int = 0


class ProductDetailOut(ProductOut):
    pass


class ProductListOut(BaseModel):
    items: List[ProductOut]
    total: int
    page: int
    page_size: int
    pages: int
