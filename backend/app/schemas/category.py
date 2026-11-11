"""Category schemas."""

import uuid
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field


class CategoryBase(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    slug: str = Field(min_length=1, max_length=120)
    description: Optional[str] = None
    image_url: Optional[str] = Field(default=None, max_length=500)
    parent_id: Optional[uuid.UUID] = None
    is_active: bool = True


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)
    slug: Optional[str] = Field(default=None, min_length=1, max_length=120)
    description: Optional[str] = None
    image_url: Optional[str] = Field(default=None, max_length=500)
    parent_id: Optional[uuid.UUID] = None
    is_active: Optional[bool] = None


class CategoryOut(CategoryBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    created_at: datetime  # ISO string in JSON


class CategoryTreeOut(CategoryOut):
    children: List["CategoryTreeOut"] = []


CategoryTreeOut.model_rebuild()
