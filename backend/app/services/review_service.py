# Review business logic. One review per user per product.

from typing import List, Optional
from pydantic import UUID4

from sqlalchemy import select, func

from app.core.exceptions import AlreadyExistsError, NotFoundError
from app.models.product import Product
from app.models.review import Review
from app.repositories.implementations.unit_of_work import UnitOfWork


class ReviewService:
    def __init__(self, uow: UnitOfWork):
        self.uow = uow

    async def list_reviews(self, product_id: UUID4, *, skip: int = 0, limit: int = 50) -> List[Review]:
        async with self.uow:
            result = await self.uow.session.execute(
                select(Review)
                .where(Review.product_id == product_id, Review.status == "approved")
                .order_by(Review.created_at.desc())
                .offset(skip)
                .limit(limit)
            )
        return list(result.scalars().all())

    async def create_review(
        self, *, product_id: UUID4, user_id: UUID4, rating: int, title: Optional[str] = None, body: Optional[str] = None
    ) -> Review:
        async with self.uow:
            product = await self.uow.session.get(Product, product_id)
            if not product:
                raise NotFoundError(resource="Product")
            existing = await self.uow.session.execute(
                select(Review).where(
                    Review.product_id == product_id, Review.user_id == user_id
                )
            )
            if existing.scalar_one_or_none():
                from app.core.exceptions import AlreadyExistsError
                raise AlreadyExistsError(resource="Review for this product")
            review = Review(
                product_id=product_id,
                user_id=user_id,
                rating=rating,
                title=title,
                body=body,
                status="pending",
            )
            self.uow.session.add(review)
            await self.uow.commit()
            await self.uow.session.refresh(review)
        return review

    async def get_product_rating(self, product_id: UUID4) -> tuple[float | None, int]:
        async with self.uow:
            result = await self.uow.session.execute(
                select(
                    func.avg(Review.rating),
                    func.count(Review.id),
                ).where(Review.product_id == product_id, Review.status == "approved")
            )
            avg, count = result.one()
        return (float(avg) if avg is not None else None, int(count))
