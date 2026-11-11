"""
Product variant model (size / colour / etc.) with its own price adjustment
and stock quantity.
"""

import uuid

from sqlalchemy import BigInteger, Boolean, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import BaseModel


class ProductVariant(BaseModel):
    __tablename__ = "product_variants"

    product_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    sku: Mapped[str] = mapped_column(String(100), unique=True, nullable=False, index=True)
    price_adjustment_minor_units: Mapped[int] = mapped_column(BigInteger, default=0, nullable=False)

    stock_quantity: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    reserved_quantity: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    low_stock_threshold: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    product: Mapped["Product"] = relationship(
        "Product", back_populates="variants", lazy="selectin"
    )
    inventory_movements: Mapped[list["Inventory"]] = relationship(
        "Inventory", back_populates="variant", lazy="selectin", cascade="all, delete-orphan"
    )
    cart_items: Mapped[list["CartItem"]] = relationship(
        "CartItem", back_populates="variant", lazy="selectin"
    )
    order_items: Mapped[list["OrderItem"]] = relationship(
        "OrderItem", back_populates="variant", lazy="selectin"
    )

    @property
    def effective_price_minor_units(self) -> int:
        """Variant price override, falling back to the base product price."""
        # Resolved by the service layer using product.base_price + adjustment.
        return self.price_adjustment_minor_units

    @property
    def available_stock(self) -> int:
        return max(0, self.stock_quantity - self.reserved_quantity)

    def __repr__(self) -> str:  # pragma: no cover
        return f"<ProductVariant {self.sku}>"
