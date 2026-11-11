"""Order repository interface."""

from typing import List, Optional
from uuid import UUID

from pydantic import UUID4

from app.models.order import Order


class OrderRepository:
    """Focused contract for order queries and mutation."""

    async def get(self, id: UUID4) -> Optional[Order]:
        ...

    async def get_by_number(self, order_number: str) -> Optional[Order]:
        ...

    async def get_by_idempotency_key(self, idempotency_key: str) -> Optional[Order]:
        ...

    async def list_for_user(
        self,
        user_id: UUID4,
        *,
        skip: int = 0,
        limit: int = 20,
    ) -> List[Order]:
        ...

    async def list_all(
        self,
        *,
        skip: int = 0,
        limit: int = 100,
        status: Optional[str] = None,
    ) -> List[Order]:
        ...

    async def count_all(self, *, status: Optional[str] = None) -> int:
        ...

    async def add(self, obj: Order) -> Order:
        ...

    async def update(self, obj: Order) -> Order:
        ...
