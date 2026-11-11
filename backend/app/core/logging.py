"""
Structured logging for Fahad Shop using structlog.

Logs are emitted as JSON in production/staging and as colored console output in
development, making them easy to ingest by log collectors (Loki, ELK, etc.).
"""

import logging
import sys

import structlog


def configure_logging() -> None:
    """Configure structlog and the standard logging bridge."""

    timestamper = structlog.processors.TimeStamper(fmt="iso", utc=True)

    shared_processors = [
        structlog.contextvars.merge_contextvars,
        structlog.processors.add_log_level,
        structlog.processors.StackInfoRenderer(),
        structlog.processors.format_exc_info,
        timestamper,
    ]

    structlog.configure(
        processors=shared_processors
        + [
            structlog.processors.dict_tracebacks,
            structlog.processors.JSONRenderer(),
        ],
        wrapper_class=structlog.make_filtering_bound_logger(logging.NOTSET),
        context_class=dict,
        logger_factory=structlog.PrintLoggerFactory(file=sys.stdout),
        cache_logger_on_first_use=True,
    )

    # Route stdlib logging through structlog so uvicorn/sqlalchemy logs are
    # captured in the same format.
    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(logging.Formatter("%(message)s"))
    logging.basicConfig(handlers=[handler], level=logging.INFO)


def get_logger(name: str = "fahad"):
    """Get a structured logger bound with the given name."""
    return structlog.get_logger(name)
