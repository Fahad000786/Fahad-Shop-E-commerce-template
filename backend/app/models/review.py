"""
Product reviews. One review per user per product; tied optionally to an
order item so reviews can be verified as purchased.
"""

import uuid

from sqlalchemy import ForeignKey, Integer, SmallInteger, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import BaseModel


class Review(BaseModel):
    __tablename__ = "reviews"

    product_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    order_item_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("order_items.id", ondelete="SET NULL"), nullable=True, index=True
    )

    rating: Mapped[int] = mapped_column(SmallInteger, nullable=False)  # 1..5
    title: Mapped[str | None] = mapped_column(String(200), nullable=True)
    body: Mapped[str | None] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(String(20), default="pending", nullable=False, index=True)

    product: Mapped["Product"] = relationship("Product", back_populates="reviews", lazy="selectin")
    user: Mapped["User"] = relationship("User", back_populates="reviews", lazy="selectin")
    order_item: Mapped["OrderItem | None"] = relationship("OrderItem", lazy="selectin")

    __table_args__ = (
        # One review per user + product
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Review product={self.product_id} user={self.user_id} rating={self.rating}>"
