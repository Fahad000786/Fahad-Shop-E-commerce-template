# Shopping cart business logic.
# The cart is persistent (one per user). Guest carts keyed by session id are
# migrated to the user's cart on login. Stock and prices are validated and
# recalculated on the server; client-submitted totals are never trusted.

from typing import List, Optional
from uuid import UUID

from pydantic import UUID4
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.exceptions import InsufficientStockError, NotFoundError
from app.models.cart import Cart, CartItem
from app.models.product_variant import ProductVariant
from app.models.product import Product
from app.repositories.implementations.unit_of_work import UnitOfWork


class CartService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def get_or_create_cart(
        self,
        *,
        user_id: Optional[UUID4] = None,
        session_id: Optional[str] = None,
    ) -> Cart:
        async with self.uow:
            cart: Optional[Cart] = None
            if user_id:
                cart = await self.uow.carts.get_by_user(user_id)
            if cart is None and session_id:
                cart = await self.uow.carts.get_by_session(session_id)
            if cart is None:
                cart = Cart(user_id=user_id, session_id=session_id)
                cart = await self.uow.carts.add(cart)
                await self.uow.commit()
        return cart

    async def migrate_guest_cart(self, *, session_id: str, user_id: UUID4) -> Cart:
        # Move a guest cart onto the logged-in user's cart (after login).
        async with self.uow:
            guest = await self.uow.carts.get_by_session(session_id)
            user_cart = await self.uow.carts.get_by_user(user_id)
            if guest is None:
                return user_cart or await self._create_empty_cart(user_id)
            if user_cart is None:
                guest.user_id = user_id
                guest.session_id = None
                await self.uow.carts.update(guest)
                await self.uow.commit()
                return guest
            for item in guest.items:
                await self._add_item_locked(user_cart, item.variant_id, item.quantity)
            await self.uow.session.delete(guest)
            await self.uow.commit()
            return user_cart

    async def _create_empty_cart(self, user_id: UUID4) -> Cart:
        async with self.uow:
            cart = Cart(user_id=user_id)
            cart = await self.uow.carts.add(cart)
            await self.uow.commit()
        return cart

    async def add_item(self, *, cart: Cart, variant_id: UUID4, quantity: int) -> Cart:
        async with self.uow:
            cart = await self.uow.session.get(Cart, cart.id)
            variant = await self.uow.session.get(ProductVariant, variant_id)
            if not variant or not variant.is_active:
                raise NotFoundError(resource="Variant")
            product = await self.uow.session.get(Product, variant.product_id)
            if not product or product.status != "active":
                raise NotFoundError(resource="Product")

            available = variant.available_stock
            existing = next((i for i in cart.items if i.variant_id == variant_id), None)
            next_qty = (existing.quantity if existing else 0) + quantity
            if next_qty > available:
                raise InsufficientStockError(
                    product=product.name, available=available, requested=next_qty
                )

            await self._add_item_locked(cart, variant_id, quantity)
            await self.uow.commit()
        return await self.get_cart_detail(cart.id)

    async def update_quantity(self, *, cart: Cart, variant_id: UUID4, quantity: int) -> Cart:
        if quantity < 1:
            return await self.remove_item(cart=cart, variant_id=variant_id)
        async with self.uow:
            cart = await self.uow.session.get(Cart, cart.id)
            variant = await self.uow.session.get(ProductVariant, variant_id)
            if not variant:
                raise NotFoundError(resource="Variant")
            if quantity > variant.available_stock:
                product = await self.uow.session.get(Product, variant.product_id)
                raise InsufficientStockError(
                    product=product.name if product else "product",
                    available=variant.available_stock,
                    requested=quantity,
                )
            item = next((i for i in cart.items if i.variant_id == variant_id), None)
            if not item:
                raise NotFoundError(resource="Cart item")
            item.quantity = quantity
            self.uow.session.add(item)
            await self.uow.commit()
        return await self.get_cart_detail(cart.id)

    async def remove_item(self, *, cart: Cart, variant_id: UUID4) -> Cart:
        async with self.uow:
            cart = await self.uow.session.get(Cart, cart.id)
            item = next((i for i in cart.items if i.variant_id == variant_id), None)
            if item:
                await self.uow.session.delete(item)
                await self.uow.commit()
        return await self.get_cart_detail(cart.id)

    async def clear_cart(self, *, cart: Cart) -> Cart:
        async with self.uow:
            cart = await self.uow.session.get(Cart, cart.id)
            for item in list(cart.items):
                await self.uow.session.delete(item)
            cart.coupon_code = None
            await self.uow.commit()
        return await self.get_cart_detail(cart.id)

    async def get_cart_detail(self, cart_id: UUID4) -> Cart:
        async with self.uow:
            result = await self.uow.session.execute(
                select(Cart)
                .options(
                    selectinload(Cart.items).selectinload(CartItem.variant).selectinload(
                        ProductVariant.product
                    )
                )
                .where(Cart.id == cart_id)
            )
            cart = result.scalar_one()
        if not cart:
            raise NotFoundError(resource="Cart")
        return cart

    async def _add_item_locked(self, cart: Cart, variant_id: UUID4, quantity: int) -> None:
        item = next((i for i in cart.items if i.variant_id == variant_id), None)
        if item:
            item.quantity += quantity
            self.uow.session.add(item)
        else:
            item = CartItem(cart_id=cart.id, variant_id=variant_id, quantity=quantity)
            self.uow.session.add(item)
            cart.items.append(item)
