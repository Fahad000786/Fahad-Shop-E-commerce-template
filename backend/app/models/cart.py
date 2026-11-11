"""
Persistent shopping cart. One cart per user (guest carts keyed by session id
can be migrated to the user cart after login).
"""

from datetime import datetime

import uuid

from sqlalchemy import Boolean, DateTime, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import BaseModel


class Cart(BaseModel):
    __tablename__ = "carts"

    user_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=True, unique=True, index=True
    )
    session_id: Mapped[str | None] = mapped_column(String(255), nullable=True, index=True)
    coupon_code: Mapped[str | None] = mapped_column(String(100), nullable=True)
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    user: Mapped["User"] = relationship("User", back_populates="cart", lazy="selectin")
    items: Mapped[list["CartItem"]] = relationship(
        "CartItem", back_populates="cart", lazy="selectin", cascade="all, delete-orphan"
    )

    @property
    def item_count(self) -> int:
        return sum(item.quantity for item in self.items)

    @property
    def subtotal_minor_units(self) -> int:
        return sum(item.line_total_minor_units for item in self.items)

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Cart {self.id} user={self.user_id}>"


class CartItem(BaseModel):
    __tablename__ = "cart_items"

    cart_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("carts.id", ondelete="CASCADE"), nullable=False, index=True
    )
    variant_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("product_variants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    quantity: Mapped[int] = mapped_column(default=1, nullable=False)

    cart: Mapped["Cart"] = relationship("Cart", back_populates="items", lazy="selectin")
    variant: Mapped["ProductVariant"] = relationship(
        "ProductVariant", back_populates="cart_items", lazy="selectin"
    )

    __table_args__ = (
        # One line per variant per cart
        {"schema": None},
    )

    @property
    def unit_price_minor_units(self) -> int:
        variant = self.variant
        if not variant:
            return 0
        return variant.product.base_price_minor_units + variant.price_adjustment_minor_units

    @property
    def line_total_minor_units(self) -> int:
        return self.unit_price_minor_units * self.quantity

    @property
    def variant_name(self) -> str:
        return self.variant.name if self.variant else ""

    @property
    def product_id(self) -> uuid.UUID:
        return self.variant.product_id if self.variant else self.variant_id

    @property
    def product_name(self) -> str:
        return self.variant.product.name if self.variant else ""

    @property
    def product_slug(self) -> str:
        return self.variant.product.slug if self.variant else ""

    @property
    def image_url(self) -> str | None:
        if not self.variant:
            return None
        images = self.variant.product.images or []
        return images[0] if images else None

    def __repr__(self) -> str:  # pragma: no cover
        return f"<CartItem variant={self.variant_id} qty={self.quantity}>"
