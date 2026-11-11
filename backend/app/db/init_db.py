"""
Seed script for initial data (roles, admin user, categories, demo coupons).

Run with:  python -m app.db.init_db   (or via Alembic / an entrypoint)

Intended for development / first-time provisioning. Production should provision
secrets and the admin user through a secure, audited process.
"""

import uuid

from app.core.config import settings
from app.core.security import hash_password
from app.db.base import BaseModel
from app.db.session import async_session_factory
from app.models.address import Address
from app.models.cart import Cart
from app.models.category import Category
from app.models.coupon import Coupon
from app.models.inventory import Inventory
from app.models.order import Order
from app.models.order_item import OrderItem
from app.models.payment import Payment
from app.models.product import Product
from app.models.product_variant import ProductVariant
from app.models.refresh_token import RefreshToken
from app.models.review import Review
from app.models.role import Role
from app.models.user import User
from app.models.wishlist import Wishlist

# Demo data mirrors the existing frontend catalogue (whole rupees -> minor units).
# Prices below are in PKR minor units (paisa): Rs. 18,999 = 1_899_900 paisa.
SEED_PRODUCTS = [
    {
        "name": "Aurora ANC Headphones",
        "slug": "aurora-anc-headphones",
        "brand": "Aurel",
        "category": "tech",
        "price_minor_units": 1_899_900,
        "compare_at_minor_units": 2_499_900,
        "description": "A quiet place, wherever you are...",
        "short_description": "Adaptive noise cancellation, 40-hour battery.",
        "specs": {"Battery": "40 hours (ANC on)", "Connectivity": "Bluetooth 5.3", "Weight": "246 g"},
        "status": "active",
        "featured": True,
        "variants": [
            {"name": "Midnight", "sku": "AUR-MID", "price_adjustment_minor_units": 0, "stock": 14},
            {"name": "Fog", "sku": "AUR-FOG", "price_adjustment_minor_units": 0, "stock": 6},
            {"name": "Clay", "sku": "AUR-CLAY", "price_adjustment_minor_units": 0, "stock": 2},
        ],
    },
    {
        "name": "Orbit S2 Smartwatch",
        "slug": "orbit-s2-smartwatch",
        "brand": "Nomad",
        "category": "tech",
        "price_minor_units": 1_450_000,
        "compare_at_minor_units": 1_790_000,
        "description": "The essentials, on your wrist...",
        "short_description": "Always-on AMOLED, up to 9 days battery.",
        "specs": {"Display": "1.4-inch AMOLED", "Battery": "Up to 9 days", "WaterRating": "5 ATM"},
        "status": "active",
        "featured": True,
        "variants": [
            {"name": "Graphite · 42mm", "sku": "ORB-GRA-42", "price_adjustment_minor_units": 0, "stock": 18},
            {"name": "Sand · 42mm", "sku": "ORB-SAN-42", "price_adjustment_minor_units": 0, "stock": 9},
            {"name": "Silver · 46mm", "sku": "ORB-SIL-46", "price_adjustment_minor_units": 1_000_000, "stock": 4},
        ],
    },
]


async def seed() -> None:
    """Insert seed data if tables are empty."""
    async with async_session_factory() as session:
        from sqlalchemy import select

        # Roles
        admin_role = await session.scalar(select(Role).where(Role.name == "admin"))
        if not admin_role:
            admin_role = Role(name="admin", description="Full platform access")
            session.add(admin_role)
        customer_role = await session.scalar(select(Role).where(Role.name == "customer"))
        if not customer_role:
            customer_role = Role(name="customer", description="Default customer role")
            session.add(customer_role)
        await session.flush()

        # Demo admin user
        admin_email = "admin@fahadshop.pk"
        existing_admin = await session.scalar(select(User).where(User.email == admin_email))
        if not existing_admin:
            admin = User(
                email=admin_email,
                password_hash=hash_password("Admin@1234"),
                full_name="Fahad Admin",
                role="admin",
                is_active=True,
                is_email_verified=True,
            )
            session.add(admin)

        # Demo customer user
        customer_email = "customer@fahadshop.pk"
        existing_customer = await session.scalar(select(User).where(User.email == customer_email))
        if not existing_customer:
            customer = User(
                email=customer_email,
                password_hash=hash_password("Customer@1234"),
                full_name="Demo Customer",
                role="customer",
                is_active=True,
                is_email_verified=True,
            )
            session.add(customer)

        await session.commit()

    print("Seed complete: roles + demo users ensured.")


if __name__ == "__main__":
    import asyncio

    asyncio.run(seed())
