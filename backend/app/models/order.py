"""
Order model (the aggregate root of a purchase).

Address and payment details are snapshotted at order time so historical orders
never change when the underlying data mutates. Money stored as BIGINT minor
units.
"""

import uuid
from datetime import datetime

from sqlalchemy import (
    BigInteger,
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import BaseModel


class Order(BaseModel):
    __tablename__ = "orders"

    order_number: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )
    guest_email: Mapped[str | None] = mapped_column(String(255), nullable=True)

    status: Mapped[str] = mapped_column(String(30), default="pending", nullable=False, index=True)
    payment_status: Mapped[str] = mapped_column(String(30), default="pending", nullable=False, index=True)

    subtotal_minor_units: Mapped[int] = mapped_column(BigInteger, default=0, nullable=False)
    discount_minor_units: Mapped[int] = mapped_column(BigInteger, default=0, nullable=False)
    shipping_minor_units: Mapped[int] = mapped_column(BigInteger, default=0, nullable=False)
    tax_minor_units: Mapped[int] = mapped_column(BigInteger, default=0, nullable=False)
    grand_total_minor_units: Mapped[int] = mapped_column(BigInteger, default=0, nullable=False)

    currency: Mapped[str] = mapped_column(String(3), default="PKR", nullable=False)

    shipping_address_snapshot: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    payment_method: Mapped[str] = mapped_column(String(50), nullable=False)
    payment_label: Mapped[str | None] = mapped_column(String(200), nullable=True)
    coupon_code: Mapped[str | None] = mapped_column(String(100), nullable=True)
    tracking_number: Mapped[str | None] = mapped_column(String(100), nullable=True)
    courier: Mapped[str | None] = mapped_column(String(100), nullable=True)
    estimated_delivery: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    idempotency_key: Mapped[str | None] = mapped_column(String(255), unique=True, nullable=True, index=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    placed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    paid_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    cancelled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    @property
    def number(self) -> str:
        return self.order_number

    user: Mapped["User | None"] = relationship("User", back_populates="orders", lazy="selectin")
    items: Mapped[list["OrderItem"]] = relationship(
        "OrderItem", back_populates="order", lazy="selectin", cascade="all, delete-orphan"
    )
    payments: Mapped[list["Payment"]] = relationship(
        "Payment", back_populates="order", lazy="selectin", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Order {self.order_number}>"
