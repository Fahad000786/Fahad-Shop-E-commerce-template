"""Celery application instance for Fahad Shop background tasks."""

from celery import Celery

from app.core.config import settings

celery_app = Celery(
    "fahad_shop",
    broker=settings.celery_broker_url,
    backend=settings.celery_result_backend,
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    worker_prefetch_multiplier=1,
    task_acks_late=True,
)
