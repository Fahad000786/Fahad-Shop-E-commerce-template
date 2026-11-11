"""User repository interface."""

from typing import List, Optional
from uuid import UUID

from pydantic import UUID4

from app.models.user import User


class UserRepository:
    """Focused contract for user lookup."""

    async def get(self, id: UUID4) -> Optional[User]:
        ...

    async def get_by_email(self, email: str) -> Optional[User]:
        ...

    async def list(self, *, skip: int = 0, limit: int = 100) -> List[User]:
        ...

    async def count(self) -> int:
        ...

    async def add(self, obj: User) -> User:
        ...

    async def update(self, obj: User) -> User:
        ...
