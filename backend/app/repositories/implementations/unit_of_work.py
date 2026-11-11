"""
Unit of Work pattern.

Coordinates multiple repositories within a single database transaction.
Checkout (order creation + stock deduction + coupon redemption + payment
recording) runs inside one Unit of Work so it is atomic.
"""

from typing import Optional

from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import async_session_factory
from app.models.cart import Cart, CartItem
from app.models.category import Category
from app.models.coupon import Coupon, CouponRedemption
from app.models.inventory import Inventory
from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.payment import Payment
from app.models.product import Product
from app.models.product_variant import ProductVariant
from app.models.refresh_token import RefreshToken
from app.models.review import Review
from app.models.user import User
from app.models.wishlist import Wishlist
from app.repositories.implementations.base import SqlAlchemyRepository
from app.repositories.implementations.cart import SqlAlchemyCartRepository
from app.repositories.implementations.coupon import SqlAlchemyCouponRepository
from app.repositories.implementations.order import SqlAlchemyOrderRepository
from app.repositories.implementations.product import SqlAlchemyProductRepository
from app.repositories.implementations.user import SqlAlchemyUserRepository


class UnitOfWork:
    def __init__(self, session: Optional[AsyncSession] = None):
        self._session = session
        self._owns_session = session is None

        # Repositories (lazy)
        self._products: Optional[SqlAlchemyProductRepository] = None
        self._orders: Optional[SqlAlchemyOrderRepository] = None
        self._carts: Optional[SqlAlchemyCartRepository] = None
        self._users: Optional[SqlAlchemyUserRepository] = None
        self._coupons: Optional[SqlAlchemyCouponRepository] = None

    @property
    def session(self) -> AsyncSession:
        if self._session is None:
            self._session = async_session_factory()
            self._owns_session = True
        return self._session

    # ------------------------------------------------------------------ repos
    @property
    def products(self) -> SqlAlchemyProductRepository:
        if self._products is None:
            self._products = SqlAlchemyProductRepository(self.session)
        return self._products

    @property
    def orders(self) -> SqlAlchemyOrderRepository:
        if self._orders is None:
            self._orders = SqlAlchemyOrderRepository(self.session)
        return self._orders

    @property
    def carts(self) -> SqlAlchemyCartRepository:
        if self._carts is None:
            self._carts = SqlAlchemyCartRepository(self.session)
        return self._carts

    @property
    def users(self) -> SqlAlchemyUserRepository:
        if self._users is None:
            self._users = SqlAlchemyUserRepository(self.session)
        return self._users

    @property
    def coupons(self) -> SqlAlchemyCouponRepository:
        if self._coupons is None:
            self._coupons = SqlAlchemyCouponRepository(self.session)
        return self._coupons

    # ------------------------------------------------------------------ generic helpers
    def _repo(self, model) -> SqlAlchemyRepository:
        return SqlAlchemyRepository(self.session, model)

    async def __aenter__(self) -> "UnitOfWork":
        if self._session is None:
            self._session = async_session_factory()
            self._owns_session = True
        # A select/refresh issued outside the unit of work can autobegin a
        # transaction; only begin one when none is active so the same session
        # (shared across requests in tests) can be reused safely.
        if not self.session.in_transaction():
            await self.session.begin()
        return self

    async def __aexit__(self, exc_type, exc, tb):
        try:
            if exc_type is not None:
                if self.session.in_transaction():
                    await self.session.rollback()
            else:
                # Commit on success regardless of session ownership; the caller
                # (e.g. get_db) is still responsible for closing the session.
                if self.session.in_transaction():
                    await self.session.commit()
        finally:
            if self._owns_session:
                await self.session.close()

    async def commit(self) -> None:
        await self.session.commit()

    async def rollback(self) -> None:
        await self.session.rollback()
