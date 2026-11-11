"""Base service: services depend on abstractions (Unit of Work), not on
concrete infrastructure. This is the Dependency Inversion Principle in practice.
"""

from abc import ABC, abstractmethod


class BaseService(ABC):
    """All services expose business operations; they never handle HTTP."""

    @abstractmethod
    async def execute(self, *args, **kwargs):
        ...
