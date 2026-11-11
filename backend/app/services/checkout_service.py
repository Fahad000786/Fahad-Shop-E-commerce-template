# Checkout business logic.
# Order creation is atomic (Unit of Work): stock is locked with SELECT FOR
# UPDATE, prices are recalculated server-side, coupons are validated, and an
# idempotency key prevents duplicate orders.

from datetime import datetime, timezone
from typing import Optional
from pydantic import UUID4

from sqlalchemy import select

from app.core.config import settings
from app.core.exceptions import (
    CouponError,
    InsufficientStockError,
    NotFoundError,
    OrderError,
)
from app.models.cart import Cart, CartItem
from app.models.coupon import Coupon, CouponRedemption
from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.payment import Payment
from app.models.product import Product
from app.models.product_variant import ProductVariant
from app.repositories.implementations.unit_of_work import UnitOfWork
from app.schemas.checkout import CheckoutCreate


class CheckoutService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def create_order(self, *, checkout: CheckoutCreate, user_id: Optional[UUID4]) -> Order:
        async with self.uow:
            # Idempotency: reject duplicate submissions with the same key.
            if checkout.idempotency_key:
                existing = await self.uow.orders.get_by_idempotency_key(
                    checkout.idempotency_key
                )
                if existing:
                    return existing

            # Resolve cart (user cart or guest session cart).
            cart: Optional[Cart] = None
            if user_id:
                cart = await self.uow.carts.get_by_user(user_id)
            if cart is None:
                raise OrderError(message="Cart is empty or not found.")
            if not cart.items:
                raise OrderError(message="Cart is empty.")

            # Lock variant rows to prevent overselling (SELECT FOR UPDATE).
            variant_ids = [ci.variant_id for ci in cart.items]
            locked = await self.uow.session.execute(
                select(ProductVariant)
                .where(ProductVariant.id.in_(variant_ids))
                .with_for_update()
            )
            variants = {v.id: v for v in locked.scalars().all()}

            # Recalculate all prices server-side; never trust client totals.
            subtotal = 0
            order_items: list[OrderItem] = []
            for ci in cart.items:
                variant = variants.get(ci.variant_id)
                if not variant or not variant.is_active:
                    raise NotFoundError(resource="Variant")
                prod_result = await self.uow.session.execute(
                    select(Product).where(Product.id == variant.product_id)
                )
                product = prod_result.scalar_one_or_none()
                if not product or product.status != "active":
                    raise NotFoundError(resource="Product")

                available = variant.available_stock
                if ci.quantity > available:
                    raise InsufficientStockError(
                        product=product.name, available=available, requested=ci.quantity
                    )

                unit_price = product.base_price_minor_units + variant.price_adjustment_minor_units
                line_total = unit_price * ci.quantity
                subtotal += line_total

                order_items.append(OrderItem(
                    variant_id=variant.id,
                    product_id=variant.product_id,
                    product_name=product.name,
                    variant_name=variant.name,
                    sku=variant.sku,
                    image_url=(product.images[0] if product.images else None),
                    unit_price_minor_units=unit_price,
                    quantity=ci.quantity,
                    line_total_minor_units=line_total,
                ))

            # Validate and compute coupon discount.
            discount = 0
            coupon_obj: Optional[Coupon] = None
            if checkout.coupon_code:
                coupon_obj = await self.uow.coupons.get_by_code(
                    checkout.coupon_code.strip().upper()
                )
                if not coupon_obj or not coupon_obj.is_active:
                    raise CouponError(message="This coupon code is not valid.")
                now = datetime.now(timezone.utc)
                if coupon_obj.starts_at and now < coupon_obj.starts_at:
                    raise CouponError(message="This coupon is not yet active.")
                if coupon_obj.expires_at and now > coupon_obj.expires_at:
                    raise CouponError(message="This coupon has expired.")
                if subtotal < (coupon_obj.min_order_amount_minor_units or 0):
                    raise CouponError(
                        message=(
                            f"Minimum order of Rs. "
                            f"{coupon_obj.min_order_amount_minor_units / 100:.0f} required."
                        )
                    )
                # Per-user limit check
                if coupon_obj.per_user_limit and user_id:
                    used = await self.uow.session.execute(
                        select(CouponRedemption).where(
                            CouponRedemption.coupon_id == coupon_obj.id,
                            CouponRedemption.user_id == user_id,
                        )
                    )
                    if len(list(used.scalars().all())) >= coupon_obj.per_user_limit:
                        raise CouponError(
                            message="You have already used this coupon the maximum number of times."
                        )
                # Global usage limit
                if coupon_obj.usage_limit and coupon_obj.used_count >= coupon_obj.usage_limit:
                    raise CouponError(message="This coupon has reached its usage limit.")

                discount = self._compute_discount(coupon_obj, subtotal)

            # Shipping
            shipping = self._compute_shipping(
                checkout.shipping_method, subtotal, coupon_obj
            )
            tax = self._compute_tax(subtotal, discount)
            grand_total = subtotal - discount + shipping + tax
            if grand_total < 0:
                grand_total = 0

            # Create order
            order_number = self._generate_order_number()
            order = Order(
                order_number=order_number,
                user_id=user_id,
                guest_email=getattr(checkout.shipping_address, "email", None),
                status="pending",
                payment_status="pending",
                subtotal_minor_units=subtotal,
                discount_minor_units=discount,
                shipping_minor_units=shipping,
                tax_minor_units=tax,
                grand_total_minor_units=grand_total,
                currency="PKR",
                shipping_address_snapshot={
                    "full_name": checkout.shipping_address.recipient_name,
                    "phone": checkout.shipping_address.phone,
                    "email": getattr(checkout.shipping_address, "email", None),
                    "line1": checkout.shipping_address.line1,
                    "line2": checkout.shipping_address.line2,
                    "city": checkout.shipping_address.city,
                    "province": checkout.shipping_address.province,
                    "postal_code": checkout.shipping_address.postal_code,
                    "country": checkout.shipping_address.country,
                },
                payment_method=checkout.payment_method,
                coupon_code=checkout.coupon_code,
                idempotency_key=checkout.idempotency_key,
                placed_at=datetime.now(timezone.utc),
            )
            self.uow.session.add(order)
            await self.uow.session.flush()

            for oi in order_items:
                oi.order_id = order.id
                self.uow.session.add(oi)

            # Deduct stock
            for ci in cart.items:
                variant = variants[ci.variant_id]
                variant.stock_quantity -= ci.quantity

            # Record coupon redemption
            if coupon_obj and user_id:
                coupon_obj.used_count += 1
                self.uow.session.add(
                    CouponRedemption(
                        coupon_id=coupon_obj.id,
                        user_id=user_id,
                        order_id=order.id,
                        discount_amount_minor_units=discount,
                    )
                )

            # Record payment (COD = pending; others via provider)
            payment = Payment(
                order_id=order.id,
                provider=checkout.payment_method,
                status="pending" if checkout.payment_method == "cod" else "initiated",
                amount_minor_units=grand_total,
                currency="PKR",
            )
            self.uow.session.add(payment)

            # Clear cart after successful order
            for item in list(cart.items):
                await self.uow.session.delete(item)
            cart.coupon_code = None

            await self.uow.commit()
            await self.uow.session.refresh(order)

        return order

    # ------------------------------------------------------------------ helpers
    @staticmethod
    def _compute_discount(coupon: Coupon, subtotal: int) -> int:
        if coupon.type == "percentage":
            discount = (subtotal * coupon.value_minor_units) // 100
            if coupon.max_discount_minor_units is not None:
                discount = min(discount, coupon.max_discount_minor_units)
            return discount
        if coupon.type == "fixed":
            return min(coupon.value_minor_units, subtotal)
        if coupon.type == "free_shipping":
            return 0
        return 0

    @staticmethod
    def _compute_shipping(method: str, subtotal: int, coupon: Optional[Coupon]) -> int:
        if coupon and coupon.type == "free_shipping":
            return 0
        free_threshold = settings.free_shipping_threshold_minor_units
        if subtotal >= free_threshold and method == "standard":
            return 0
        rates = {
            "standard": settings.shipping_standard_minor_units,
            "express": settings.shipping_express_minor_units,
            "same_day": settings.shipping_same_day_minor_units,
        }
        return rates.get(method, settings.shipping_standard_minor_units)

    @staticmethod
    def _compute_tax(subtotal: int, discount: int) -> int:
        taxable = max(0, subtotal - discount)
        return (taxable * settings.tax_rate_percent) // 100

    @staticmethod
    def _generate_order_number() -> str:
        now = datetime.now(timezone.utc)
        return f"FS-{now.year}-{now.strftime('%m%d')}-{now.microsecond}"
