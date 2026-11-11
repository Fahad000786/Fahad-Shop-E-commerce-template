# Admin endpoints. RBAC: admin or staff role required.

from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db, get_current_active_user, require_role
from app.db.session import async_session_factory
from app.models.category import Category
from app.models.product import Product
from app.models.product_variant import ProductVariant
from app.models.user import User
from app.repositories.implementations.unit_of_work import UnitOfWork
from app.schemas.admin import DashboardStats, AdminOrderUpdate
from app.schemas.coupon import CouponCreate, CouponUpdate, CouponOut
from app.schemas.checkout import OrderOut
from app.schemas.product import ProductCreate, ProductOut, ProductUpdate
from app.services.admin_service import AdminService
from app.services.coupon_service import CouponService
from app.services.order_service import OrderService
from app.services.product_service import ProductService

router = APIRouter()


def _admin_service(session: AsyncSession = Depends(get_db)) -> AdminService:
    return AdminService(UnitOfWork(session))


def _coupon_service(session: AsyncSession = Depends(get_db)) -> CouponService:
    return CouponService(UnitOfWork(session))


def _order_service(session: AsyncSession = Depends(get_db)) -> OrderService:
    return OrderService(UnitOfWork(session))


def _product_service(session: AsyncSession = Depends(get_db)) -> ProductService:
    return ProductService(UnitOfWork(session))


# ------------------------------------------------------------------ dashboard
@router.get("/dashboard", response_model=DashboardStats)
async def dashboard(
    service: AdminService = Depends(_admin_service),
    current_user: dict = Depends(require_role("admin", "staff")),
):
    return await service.dashboard_stats()


# ------------------------------------------------------------------ orders
@router.get("/orders", response_model=List[OrderOut])
async def admin_list_orders(
    service: OrderService = Depends(_order_service),
    current_user: dict = Depends(require_role("admin", "staff")),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    status: Optional[str] = Query(None),
):
    return await service.list_all_orders(skip=skip, limit=limit, status=status)


@router.get("/orders/{order_id}", response_model=OrderOut)
async def admin_get_order(
    order_id: UUID,
    service: OrderService = Depends(_order_service),
    current_user: dict = Depends(require_role("admin", "staff")),
):
    return await service.get_order(order_id, user_id=None)


@router.patch("/orders/{order_id}", response_model=OrderOut)
async def admin_update_order(
    order_id: UUID,
    payload: AdminOrderUpdate,
    service: OrderService = Depends(_order_service),
    current_user: dict = Depends(require_role("admin", "staff")),
):
    order = await service.update_order_status(order_id, payload.status)
    if payload.tracking_number is not None or payload.courier is not None:
        order = await service.update_tracking(
            order_id,
            tracking_number=payload.tracking_number,
            courier=payload.courier,
        )
    return order


# ------------------------------------------------------------------ customers
@router.get("/customers", response_model=List[dict])
async def admin_list_customers(
    service: AdminService = Depends(_admin_service),
    current_user: dict = Depends(require_role("admin", "staff")),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    customers = await service.list_customers(skip=skip, limit=limit)
    return [
        {
            "id": str(c.id),
            "email": c.email,
            "full_name": c.full_name,
            "phone": c.phone,
            "is_active": c.is_active,
            "role": c.role,
            "created_at": c.created_at.isoformat(),
        }
        for c in customers
    ]


@router.patch("/customers/{user_id}/status", response_model=dict)
async def admin_set_customer_status(
    user_id: UUID,
    is_active: bool,
    service: AdminService = Depends(_admin_service),
    current_user: dict = Depends(require_role("admin", "staff")),
):
    user = await service.set_customer_status(user_id, is_active)
    return {"id": str(user.id), "is_active": user.is_active}


# ------------------------------------------------------------------ coupons
@router.get("/coupons", response_model=List[CouponOut])
async def admin_list_coupons(
    service: CouponService = Depends(_coupon_service),
    current_user: dict = Depends(require_role("admin", "staff")),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
):
    return await service.list_coupons(skip=skip, limit=limit)


@router.post("/coupons", response_model=CouponOut, status_code=status.HTTP_201_CREATED)
async def admin_create_coupon(
    payload: CouponCreate,
    service: CouponService = Depends(_coupon_service),
    current_user: dict = Depends(require_role("admin", "staff")),
):
    return await service.create_coupon(payload)


@router.patch("/coupons/{coupon_id}", response_model=CouponOut)
async def admin_update_coupon(
    coupon_id: UUID,
    payload: CouponUpdate,
    service: CouponService = Depends(_coupon_service),
    current_user: dict = Depends(require_role("admin", "staff")),
):
    return await service.update_coupon(coupon_id, payload)


# ------------------------------------------------------------------ products (admin)
@router.post("/products", response_model=ProductOut, status_code=status.HTTP_201_CREATED)
async def admin_create_product(
    payload: ProductCreate,
    current_user: dict = Depends(require_role("admin", "staff")),
):
    async with async_session_factory() as session:
        async with UnitOfWork(session) as uow:
            category = await uow.session.get(Category, payload.category_id)
            if not category:
                from app.core.exceptions import NotFoundError
                raise NotFoundError(resource="Category")
            product = Product(
                category_id=payload.category_id,
                name=payload.name,
                slug=payload.slug,
                description=payload.description,
                short_description=payload.short_description,
                sku=payload.sku,
                brand=payload.brand,
                base_price_minor_units=payload.base_price_minor_units,
                compare_at_price_minor_units=payload.compare_at_price_minor_units,
                images=payload.images,
                specifications=payload.specifications,
                status=payload.status,
                featured=payload.featured,
            )
            product = await uow.products.add(product)
            await uow.commit()
            await uow.session.refresh(product)
            return product
