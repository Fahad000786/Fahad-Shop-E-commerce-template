"""
Product model.

Money is stored as BIGINT minor units (paisa for PKR). No floats anywhere.
"""

import uuid

from sqlalchemy import (
    BigInteger,
    Boolean,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import BaseModel


class Product(BaseModel):
    __tablename__ = "products"

    category_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("categories.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    slug: Mapped[str] = mapped_column(String(220), unique=True, nullable=False, index=True)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    short_description: Mapped[str | None] = mapped_column(Text, nullable=True)
    sku: Mapped[str | None] = mapped_column(String(100), unique=True, nullable=True, index=True)
    brand: Mapped[str | None] = mapped_column(String(100), nullable=True, index=True)

    # Monetary values in minor units (BIGINT)
    base_price_minor_units: Mapped[int] = mapped_column(BigInteger, nullable=False)
    compare_at_price_minor_units: Mapped[int | None] = mapped_column(BigInteger, nullable=True)

    images: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    specifications: Mapped[dict | None] = mapped_column(JSON, default=None, nullable=True)

    status: Mapped[str] = mapped_column(String(20), default="active", nullable=False, index=True)
    featured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)

    # Denormalized review stats
    avg_rating: Mapped[float | None] = mapped_column(default=None, nullable=True)
    review_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    category: Mapped["Category"] = relationship(
        "Category", back_populates="products", lazy="selectin"
    )
    variants: Mapped[list["ProductVariant"]] = relationship(
        "ProductVariant", back_populates="product", lazy="selectin", cascade="all, delete-orphan"
    )
    order_items: Mapped[list["OrderItem"]] = relationship(
        "OrderItem", back_populates="product", lazy="selectin"
    )
    reviews: Mapped[list["Review"]] = relationship(
        "Review", back_populates="product", lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Product {self.slug}>"
