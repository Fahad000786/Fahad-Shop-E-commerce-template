# Admin dashboard schemas.

import uuid
from typing import List, Optional

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.checkout import OrderOut
from app.schemas.user import UserOut


class DashboardStats(BaseModel):
    total_revenue_minor_units: int
    total_orders: int
    total_customers: int
    total_products: int
    average_order_value_minor_units: int
    pending_orders: int
    low_stock_products: int


class BestSellingProduct(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    units_sold: int
    revenue_minor_units: int


class RevenuePoint(BaseModel):
    date: str
    revenue_minor_units: int


class AdminOrderOut(OrderOut):
    customer_email: Optional[str]
    customer_name: Optional[str]


class AdminOrderUpdate(BaseModel):
    status: str
    tracking_number: Optional[str] = None
    courier: Optional[str] = None
    notes: Optional[str] = None


class CustomerOut(UserOut):
    order_count: int = 0
    total_spent_minor_units: int = 0


class PaginatedOrders(BaseModel):
    items: List[AdminOrderOut]
    total: int
    page: int
    page_size: int
    pages: int
