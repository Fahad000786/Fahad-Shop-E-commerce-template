# Fahad Shop FastAPI application.
# Clean Architecture: thin controllers, service layer, repository pattern,
# Unit of Work, dependency inversion.

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.exceptions import AppException
from app.core.logging import configure_logging, get_logger
from app.db.session import engine, init_db
from app.middleware.request_id import RequestIDMiddleware
from app.api.v1.router import api_router

logger = get_logger("fahad.app")


@asynccontextmanager
async def lifespan(app: FastAPI):
    configure_logging()
    # Create tables (development convenience). Production uses Alembic migrations.
    await init_db()
    logger.info("application.startup", environment=settings.environment)
    yield
    await engine.dispose()
    logger.info("application.shutdown")


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Fahad Shop — production-ready e-commerce backend",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url=f"{settings.api_v1_str}/openapi.json",
)

# --------------------------------------------------------------------------- middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(RequestIDMiddleware)


@app.exception_handler(AppException)
async def app_exception_handler(request: Request, exc: AppException):
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": True,
            "code": exc.code,
            "message": exc.message,
            "details": exc.details,
        },
        headers=exc.headers,
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.exception("unhandled.error", path=request.url.path, error=str(exc))
    return JSONResponse(
        status_code=500,
        content={"error": True, "code": "internal.error", "message": "Internal server error."},
    )


# --------------------------------------------------------------------------- routes
app.include_router(api_router, prefix=settings.api_v1_str)


@app.get("/health", tags=["system"])
async def health():
    return {"status": "ok", "service": settings.app_name, "version": settings.app_version}
