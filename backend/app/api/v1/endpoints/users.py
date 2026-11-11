# User profile and address endpoints.

from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_db, get_current_active_user
from app.db.session import async_session_factory
from app.repositories.implementations.unit_of_work import UnitOfWork
from app.schemas.user import (
    UserOut,
    UserUpdate,
    AddressCreate,
    AddressUpdate,
    AddressOut,
)
from app.services.user_service import UserService

router = APIRouter()


def _user_service(session: AsyncSession = Depends(get_db)) -> UserService:
    return UserService(UnitOfWork(session))


@router.get("/me", response_model=UserOut)
async def get_profile(
    service: UserService = Depends(_user_service),
    current_user: dict = Depends(get_current_active_user),
):
    return await service.get_profile(UUID(current_user["id"]))


@router.put("/me", response_model=UserOut)
async def update_profile(
    payload: UserUpdate,
    service: UserService = Depends(_user_service),
    current_user: dict = Depends(get_current_active_user),
):
    return await service.update_profile(UUID(current_user["id"]), payload)


@router.get("/addresses", response_model=List[AddressOut])
async def list_addresses(
    service: UserService = Depends(_user_service),
    current_user: dict = Depends(get_current_active_user),
):
    return await service.list_addresses(UUID(current_user["id"]))


@router.post(
    "/addresses", response_model=AddressOut, status_code=status.HTTP_201_CREATED
)
async def add_address(
    payload: AddressCreate,
    service: UserService = Depends(_user_service),
    current_user: dict = Depends(get_current_active_user),
):
    return await service.add_address(UUID(current_user["id"]), payload)


@router.put("/addresses/{address_id}", response_model=AddressOut)
async def update_address(
    address_id: UUID,
    payload: AddressUpdate,
    service: UserService = Depends(_user_service),
    current_user: dict = Depends(get_current_active_user),
):
    return await service.update_address(UUID(current_user["id"]), address_id, payload)


@router.delete("/addresses/{address_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_address(
    address_id: UUID,
    service: UserService = Depends(_user_service),
    current_user: dict = Depends(get_current_active_user),
):
    await service.delete_address(UUID(current_user["id"]), address_id)
    return None


@router.post("/addresses/{address_id}/default", response_model=AddressOut)
async def set_default_address(
    address_id: UUID,
    service: UserService = Depends(_user_service),
    current_user: dict = Depends(get_current_active_user),
):
    return await service.set_default_address(UUID(current_user["id"]), address_id)
