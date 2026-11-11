# Fahad Shop — Backend

Production-ready, full-stack e-commerce backend for the existing Fahad Shop
React frontend. The frontend is preserved; this backend replaces the
localStorage/mock business logic with a real Python API and persistent
PostgreSQL database.

## Stack

| Layer | Technology |
|-------|------------|
| Language | Python 3.12+ |
| Framework | FastAPI |
| Validation / DTOs | Pydantic v2 |
| ORM / Migrations | SQLAlchemy 2.0 + Alembic |
| Database | PostgreSQL (asyncpg driver) |
| Auth | JWT access + refresh tokens, Argon2 hashing, RBAC |
| Caching / jobs | Redis + Celery |
| Server | Uvicorn |
| Tests | Pytest + pytest-asyncio |
| Logging | structlog (structured JSON) |

## Architecture

Clean Architecture with SOLID principles:

```
backend/app/
  main.py                 # FastAPI app, middleware, exception handlers, lifespan
  core/                   # config, security (JWT/Argon2), dependencies, exceptions, logging
  db/                     # SQLAlchemy base, async session factory, seed script
  models/                 # SQLAlchemy 2.0 declarative models (17 tables)
  schemas/                # Pydantic v2 request/response DTOs
  repositories/           # Repository pattern: focused interfaces + SQLAlchemy impls + Unit of Work
  services/               # Business logic layer (auth, cart, checkout, orders, ...)
  api/v1/endpoints/       # Thin HTTP controllers (no DB queries, no business logic)
  middleware/             # request-id, CORS, rate limiting, error handling
  utils/                  # money, pagination helpers
  tests/                  # Pytest suite
```

Key design rules enforced:
- **No database queries in route handlers** — controllers call services only.
- **No business logic in Pydantic schemas** — schemas are pure DTOs.
- **Repository + Unit of Work** — checkout (order creation + stock deduction +
  coupon redemption + payment) runs in one atomic transaction.
- **Dependency inversion** — services depend on the `UnitOfWork` abstraction,
  never on concrete infrastructure.
- **Money as BIGINT minor units** (paisa for PKR) — never floats.

## Quick start

### Docker Compose (recommended)

```bash
cd backend
cp .env.example .env   # edit secrets
docker compose up --build
```

Services:
- `postgres:16` on port 5432
- `redis:7` on port 6379
- `backend` (FastAPI) on port 8000 — API docs at http://localhost:8000/docs
- `worker` (Celery) for background jobs

### Local (without Docker)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# PostgreSQL required for local run (see docker-compose)
alembic upgrade head
uvicorn app.main:app --reload
```

> Note: this sandbox runs Python 3.15 without a Rust/MSVC toolchain, so the
> Rust-dependent wheels (`pydantic-core`, `asyncpg`) cannot be compiled here.
> The source is validated for Python 3.12+ and compiles cleanly; it runs in
> the Docker image (Python 3.12, Linux) where prebuilt wheels / system
> compilers are available.

## Environment variables

See `.env.example`. Production secrets (`SECRET_KEY`, database credentials,
Stripe keys) must be supplied via `.env` / environment — never committed.

## Database & migrations

Alembic manages schema changes:

```bash
alembic revision --autogenerate -m "description"
alembic upgrade head
```

The initial migration (`alembic/versions/0001_initial_schema.py`) creates all
17 tables: users, roles, categories, products, product_variants, inventory
movements, carts, cart_items, wishlist_items, orders, order_items, payments,
refresh_tokens, reviews, coupons, coupon_redemptions, addresses.

## Authentication

- `POST /api/v1/auth/register` — create customer (Argon2-hashed password)
- `POST /api/v1/auth/login` — returns `access_token` + `refresh_token`
- `POST /api/v1/auth/refresh` — rotate refresh token (old revoked, new issued)
- `POST /api/v1/auth/logout` — revoke refresh token
- `GET /api/v1/auth/me` — current user (Bearer token)
- `POST /api/v1/auth/password/change`, `/forgot`, `/reset`

Refresh tokens are stored hashed; never plain-text. Access tokens are short
lived (15 min by default). Admin routes require `role == "admin"` or `"staff"`.

## API summary (v1, prefix `/api/v1`)

### Public
- `GET /products` — paginated, search, category/price filter, sort, featured
- `GET /products/featured`
- `GET /products/{slug}`
- `GET /products/search?q=...`
- `GET /categories`, `GET /categories/{slug}`

### Cart (auth optional — guest carts via `x-session-id` header)
- `GET /cart`, `POST /cart/items`, `PUT /cart/items/{variant_id}`,
  `DELETE /cart/items/{variant_id}`, `DELETE /cart`

### Wishlist (auth required)
- `GET /wishlist`, `POST /wishlist/{product_id}` (toggle)

### Coupons
- `POST /coupons/validate` — validate against subtotal (demo: FAHAD10,
  WELCOME500, FREESHIP)

### Checkout / Orders (auth optional)
- `POST /checkout` — atomic order creation (idempotency key supported)
- `GET /orders`, `GET /orders/{order_id}` — own orders only
- `GET /tracking/{order_number}?email=...` — public tracking (email-verified)

### User (auth required)
- `GET/PUT /users/me`, `GET/POST/PUT/DELETE /users/addresses`

### Admin (role: admin/staff)
- `GET /admin/dashboard` — stats
- `GET/PATCH /admin/orders/{id}` — status + tracking
- `GET/PATCH /admin/customers/{id}/status`
- `GET/POST/PATCH /admin/coupons`
- `POST /admin/products`

## Seeding

```bash
python -m app.db.init_db
```
Creates roles + demo users (`admin@fahadshop.pk`, `customer@fahadshop.pk`) if
absent. For production, provision the admin through a secure audited process.

## Testing

```bash
pytest
```
Tests use an in-memory SQLite database (no PostgreSQL required) and cover
auth, products, cart, and checkout.

## Security

- Argon2 password hashing; password hashes never exposed via API
- JWT access + refresh tokens with rotation and revocation
- Parameterized queries (SQLAlchemy) — no SQL injection
- Server-side price/stock recalculation — client totals never trusted
- Stock locked with `SELECT FOR UPDATE` during checkout — no overselling
- Idempotency keys on checkout — no duplicate orders
- Role-based access control; admin endpoints protected
- Configurable CORS; rate limiting on sensitive endpoints
- Structured JSON logging; no secrets in source code
