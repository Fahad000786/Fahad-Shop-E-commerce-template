"""
User profile and address business logic. Ownership is enforced in every
operation (customers only touch their own data).
"""

from typing import List
from pydantic import UUID4

from app.core.exceptions import NotFoundError, PermissionDeniedError
from app.models.address import Address
from app.models.user import User
from app.repositories.implementations.unit_of_work import UnitOfWork
from app.schemas.user import AddressCreate, AddressUpdate, UserUpdate


class UserService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    # ------------------------------------------------------------------ profile
    async def get_profile(self, user_id: UUID4) -> User:
        async with self.uow:
            user = await self.uow.users.get(user_id)
        if not user:
            raise NotFoundError(resource="User")
        return user

    async def update_profile(self, user_id: UUID4, data: UserUpdate) -> User:
        async with self.uow:
            user = await self.uow.users.get(user_id)
            if not user:
                raise NotFoundError(resource="User")

            update_data = data.model_dump(exclude_unset=True)
            if "email" in update_data and update_data["email"]:
                new_email = update_data["email"].strip().lower()
                if new_email != user.email:
                    existing = await self.uow.users.get_by_email(new_email)
                    if existing:
                        from app.core.exceptions import AlreadyExistsError

                        raise AlreadyExistsError(resource="Account with this email")
                    update_data["email"] = new_email

            for field, value in update_data.items():
                setattr(user, field, value)
            await self.uow.users.update(user)
            await self.uow.commit()
            await self.uow.session.refresh(user)
        return user

    # ------------------------------------------------------------------ addresses
    async def list_addresses(self, user_id: UUID4) -> List[Address]:
        async with self.uow:
            user = await self.uow.users.get(user_id)
        if not user:
            raise NotFoundError(resource="User")
        return user.addresses

    async def add_address(self, user_id: UUID4, data: AddressCreate) -> Address:
        async with self.uow:
            user = await self.uow.users.get(user_id)
            if not user:
                raise NotFoundError(resource="User")
            address = Address(user_id=user_id, **data.model_dump())
            # If marked default, unset other defaults
            if data.is_default:
                for a in user.addresses:
                    a.is_default = False
                    self.uow.session.add(a)
            self.uow.session.add(address)
            await self.uow.commit()
            await self.uow.session.refresh(address)
        return address

    async def update_address(self, user_id: UUID4, address_id: UUID4, data: AddressUpdate) -> Address:
        async with self.uow:
            address = await self.uow.session.get(Address, address_id)
            if not address or address.user_id != user_id:
                raise NotFoundError(resource="Address")
            update_data = data.model_dump(exclude_unset=True)
            if update_data.get("is_default"):
                user = await self.uow.users.get(user_id)
                for a in user.addresses:
                    a.is_default = False
                    self.uow.session.add(a)
            for field, value in update_data.items():
                setattr(address, field, value)
            self.uow.session.add(address)
            await self.uow.commit()
            await self.uow.session.refresh(address)
        return address

    async def delete_address(self, user_id: UUID4, address_id: UUID4) -> bool:
        async with self.uow:
            address = await self.uow.session.get(Address, address_id)
            if not address or address.user_id != user_id:
                raise NotFoundError(resource="Address")
            await self.uow.session.delete(address)
            await self.uow.commit()
        return True

    async def set_default_address(self, user_id: UUID4, address_id: UUID4) -> Address:
        async with self.uow:
            user = await self.uow.users.get(user_id)
            if not user:
                raise NotFoundError(resource="User")
            target = None
            for a in user.addresses:
                if a.id == address_id:
                    target = a
                elif a.is_default:
                    a.is_default = False
                    self.uow.session.add(a)
            if not target:
                raise NotFoundError(resource="Address")
            target.is_default = True
            self.uow.session.add(target)
            await self.uow.commit()
            await self.uow.session.refresh(target)
        return target
