"""
Customer wishlist (saved products).
"""

import uuid

from sqlalchemy import ForeignKey
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import BaseModel


class Wishlist(BaseModel):
    __tablename__ = "wishlist_items"

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    product_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True
    )

    user: Mapped["User"] = relationship("User", back_populates="wishlist_items", lazy="selectin")
    product: Mapped["Product"] = relationship("Product", lazy="selectin")

    __table_args__ = (
        # One wishlist entry per user + product
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Wishlist user={self.user_id} product={self.product_id}>"
