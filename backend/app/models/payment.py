"""
Payment records. provider_data is JSONB for gateway-specific payloads (OCP:
new gateways need no schema change). Raw card details are never stored.
"""

import uuid
from datetime import datetime

from sqlalchemy import (
    BigInteger,
    DateTime,
    ForeignKey,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import BaseModel


class Payment(BaseModel):
    __tablename__ = "payments"

    order_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("orders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    provider: Mapped[str] = mapped_column(String(50), nullable=False, index=True)  # cod | stripe | jazzcash | ...
    provider_payment_id: Mapped[str | None] = mapped_column(String(255), nullable=True, index=True)
    status: Mapped[str] = mapped_column(String(30), default="pending", nullable=False, index=True)

    amount_minor_units: Mapped[int] = mapped_column(BigInteger, nullable=False)
    currency: Mapped[str] = mapped_column(String(3), default="PKR", nullable=False)

    provider_data: Mapped[dict | None] = mapped_column(JSON, default=dict, nullable=True)
    proof_url: Mapped[str | None] = mapped_column(Text, nullable=True)  # bank transfer receipt
    failure_reason: Mapped[str | None] = mapped_column(Text, nullable=True)

    order: Mapped["Order"] = relationship("Order", back_populates="payments", lazy="selectin")

    def __repr__(self) -> str:  # pragma: no cover
        return f"<Payment {self.provider} {self.status}>"
