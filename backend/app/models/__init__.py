"""Fahad Shop domain models (SQLAlchemy 2.0).

Importing this package registers every model with ``Base.metadata`` so that
Alembic autogeneration and ``Base.metadata.create_all`` see the full schema.
"""

from app.models.address import Address  # noqa: F401
from app.models.cart import Cart, CartItem  # noqa: F401
from app.models.category import Category  # noqa: F401
from app.models.coupon import Coupon, CouponRedemption  # noqa: F401
from app.models.inventory import Inventory  # noqa: F401
from app.models.order import Order  # noqa: F401
from app.models.order_item import OrderItem  # noqa: F401
from app.models.payment import Payment  # noqa: F401
from app.models.product import Product  # noqa: F401
from app.models.product_variant import ProductVariant  # noqa: F401
from app.models.refresh_token import RefreshToken  # noqa: F401
from app.models.review import Review  # noqa: F401
from app.models.role import Role  # noqa: F401
from app.models.user import User  # noqa: F401
from app.models.wishlist import Wishlist  # noqa: F401
