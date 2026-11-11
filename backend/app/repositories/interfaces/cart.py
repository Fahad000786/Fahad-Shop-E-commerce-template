"""Cart repository interface."""

from typing import List, Optional
from uuid import UUID

from pydantic import UUID4

from app.models.cart import Cart


class CartRepository:
    """Focused contract for persistent cart access."""

    async def get(self, id: UUID4) -> Optional[Cart]:
        ...

    async def get_by_user(self, user_id: UUID4) -> Optional[Cart]:
        ...

    async def get_by_session(self, session_id: str) -> Optional[Cart]:
        ...

    async def add(self, obj: Cart) -> Cart:
        ...

    async def update(self, obj: Cart) -> Cart:
        ...

    async def delete(self, id: UUID4) -> bool:
        ...
