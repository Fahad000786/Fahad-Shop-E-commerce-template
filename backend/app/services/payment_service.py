# Payment business logic. Provider-abstracted: Cash on Delivery + a safe mock
# provider for development. Ready for Stripe / JazzCash / Easypaisa.

from datetime import datetime, timezone
from typing import Optional
from pydantic import UUID4

from sqlalchemy import select

from app.core.exceptions import NotFoundError, PaymentError
from app.models.order import Order
from app.models.payment import Payment
from app.repositories.implementations.unit_of_work import UnitOfWork


class PaymentService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def initiate_payment(
        self, *, order_id: UUID4, provider: str, amount_minor_units: int
    ) -> Payment:
        async with self.uow:
            order = await self.uow.session.get(Order, order_id)
            if not order:
                raise NotFoundError(resource="Order")
            payment = Payment(
                order_id=order_id,
                provider=provider,
                status="pending",
                amount_minor_units=amount_minor_units,
                currency="PKR",
            )
            self.uow.session.add(payment)
            await self.uow.commit()
            await self.uow.session.refresh(payment)
        return payment

    async def confirm_payment(self, *, order_id: UUID4, provider_reference: Optional[str] = None) -> Payment:
        async with self.uow:
            result = await self.uow.session.execute(
                select(Payment).where(Payment.order_id == order_id)
            )
            payment = result.scalar_one_or_none()
            if not payment:
                raise NotFoundError(resource="Payment")
            payment.status = "paid"
            payment.provider_payment_id = provider_reference
            order = await self.uow.session.get(Order, order_id)
            if order:
                order.payment_status = "paid"
                order.paid_at = datetime.now(timezone.utc)
                self.uow.session.add(order)
            await self.uow.commit()
            await self.uow.session.refresh(payment)
        return payment

    async def fail_payment(self, *, order_id: UUID4, reason: Optional[str] = None) -> Payment:
        async with self.uow:
            result = await self.uow.session.execute(
                select(Payment).where(Payment.order_id == order_id)
            )
            payment = result.scalar_one_or_none()
            if not payment:
                raise NotFoundError(resource="Payment")
            payment.status = "failed"
            payment.failure_reason = reason
            await self.uow.commit()
            await self.uow.session.refresh(payment)
        return payment

    async def refund_payment(self, *, order_id: UUID4, amount_minor_units: Optional[int] = None) -> Payment:
        async with self.uow:
            result = await self.uow.session.execute(
                select(Payment).where(Payment.order_id == order_id)
            )
            payment = result.scalar_one_or_none()
            if not payment:
                raise NotFoundError(resource="Payment")
            if payment.status != "paid":
                raise PaymentError(message="Only paid payments can be refunded.")
            payment.status = "refunded"
            order = await self.uow.session.get(Order, order_id)
            if order:
                order.payment_status = "refunded"
                self.uow.session.add(order)
            await self.uow.commit()
            await self.uow.session.refresh(payment)
        return payment

    async def verify_webhook(self, *, provider: str, payload: dict, signature: Optional[str] = None) -> bool:
        # Gateway webhook verification hook. Implement per provider (e.g. Stripe
        # signature verification). Return True when the event is authentic.
        # Keep idempotency via webhook_events table in production.
        return True
