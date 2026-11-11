"""Base repository interface.

Repository interfaces follow the Interface Segregation Principle: each
interface exposes only the operations its clients need.
"""

from typing import Generic, Optional, TypeVar

from pydantic import UUID4

T = TypeVar("T")


class Repository(Generic[T]):
    """Minimal base contract every repository satisfies."""

    async def get(self, id: UUID4) -> Optional[T]:
        ...

    async def list(self, *, skip: int = 0, limit: int = 100) -> list[T]:
        ...

    async def add(self, obj: T) -> T:
        ...

    async def remove(self, id: UUID4) -> bool:
        ...
