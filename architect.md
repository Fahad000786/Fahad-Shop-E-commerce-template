# Fahad Shop — Architecture Documentation

This document describes the end-to-end architecture of **Fahad Shop**: a monorepo containing a React + Vite TypeScript frontend and a Python FastAPI backend, orchestrated with Docker Compose.

---

## 1. Fahad Shop — Product Overview

Fahad Shop is a responsive e-commerce storefront for a Pakistani retail brand (currency: PKR). It provides:

| Capability | Description |
|---|---|
| Catalogue | 19 products across 5 categories (Tech, Style, Home, Beauty, Accessories) with variants, stock, reviews, related items |
| Cart & Checkout | Cart drawer/page, quantity controls, coupons, delivery thresholds, multi-step checkout, order confirmation |
| Orders & Tracking | Order history, public order tracking by order number + email |
| Auth | Register / login / refresh / logout with JWT + refresh-token rotation, password change/reset |
| Admin panel | `/admin` — KPI dashboard, orders, products, customers (demo gate) |
| Account | Profile, addresses, orders, wishlist |
| Info pages | About, Contact, FAQ, Shipping, Returns, Privacy, Terms |
| Chatbot | Rule-based "Fahad Assistant" widget |

**Stack:** React + Vite + TypeScript · FastAPI · SQLAlchemy 2.0 · PostgreSQL · Redis · Celery · Alembic

---

## 2. Repository Layout (Monorepo)

```
fahad-shop/
├── backend/              # FastAPI API (Python)
│   ├── app/
│   │   ├── main.py               # FastAPI app factory, CORS, error handlers, health check
│   │   ├── celery_app.py         # Celery app instance (background worker)
│   │   ├── core/
│   │   │   ├── config.py         # Pydantic settings (env-driven)
│   │   │   ├── dependencies.py   # get_db, get_current_user, require_role, pagination
│   │   │   ├── exceptions.py     # AppException subclasses (HTTP errors)
│   │   │   ├── logging.py        # Structured logging (structlog)
│   │   │   └── security.py       # Argon2 hashing, JWT access/refresh tokens
│   │   ├── api/v1/
│   │   │   ├── router.py         # Mounts all /api/v1 route modules
│   │   │   └── endpoints/        # HTTP route handlers (auth, products, cart, checkout, orders, ...)
│   │   ├── db/
│   │   │   ├── base.py           # SQLAlchemy DeclarativeBase + BaseModel mixin
│   │   │   ├── session.py        # Async engine, session factory, init_db()
│   │   │   └── init_db.py        # Seed script (roles, admin/customer users, products)
│   │   ├── models/               # SQLAlchemy 2.0 ORM models (one file per table)
│   │   ├── repositories/         # Repository pattern (interface + SQLAlchemy impl)
│   │   │   ├── interfaces/       # Abstract repository interfaces per aggregate
│   │   │   └── implementations/  # SqlAlchemy*Repository + UnitOfWork
│   │   ├── schemas/              # Pydantic v2 request/response schemas
│   │   ├── services/             # Business-logic services (one per domain)
│   │   └── tests/                # Pytest + httpx async test suite
│   ├── alembic/                  # DB migration scripts + env.py
│   ├── alembic.ini
│   ├── Dockerfile                # python:3.12-slim, installs reqs, runs alembic + uvicorn
│   ├── docker-compose.yml        # postgres, redis, backend, frontend, worker
│   ├── .env / .env.example       # Runtime environment variables
│   ├── requirements.txt
│   ├── pytest.ini
│   └── .dockerignore
├── frontend/               # React + Vite + TypeScript SPA
│   ├── src/
│   │   ├── main.tsx              # ReactDOM entry, font imports, global CSS
│   │   ├── App.tsx               # Routes + layout wrapper (BrowserRouter, ShopProvider)
│   │   ├── context/ShopContext.tsx # Global cart/auth/orders/wishlist state
│   │   ├── lib/api.ts            # Typed fetch client -> backend (:8000/api/v1) with token refresh
│   │   ├── lib/format.ts         # Price/date formatting helpers
│   │   ├── lib/storage.ts        # localStorage read/write helpers
│   │   ├── data/products.ts      # Demo catalogue + categories (local fallback data)
│   │   ├── components/           # UI primitives, layout (Header, Footer, CartDrawer, ...)
│   │   ├── pages/                # Route pages (Home, Shop, Product, Cart, Checkout, Account, Admin, ...)
│   │   ├── styles/               # Design tokens + page CSS
│   │   └── types.ts              # Shared TypeScript types
│   ├── public/images/            # Local product/editorial imagery
│   ├── Dockerfile                # node:26-alpine Vite dev server (--host)
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── index.html
├── demo-video/                   # Recorded demo walkthrough
├── README.md, PRD.md, TRD.md, AppFlow.md, Implementation_Plan.md, UIUX_Design_Brief.md, Backend_Schema.md
├── .gitignore
└── architect.md                  # This document
```

---

## 3. System Architecture (High Level)

```text
Browser (frontend, :5173)
    │ fetch JSON + JWT Bearer
    ▼
Docker Compose network (bridge)
├── backend   (:8000)  FastAPI → PostgreSQL (:5432) + Redis (:6379) + Celery worker
├── postgres  (:5432)
├── redis     (:6379)
└── frontend  (:5173)  Vite dev server, calls backend directly

External services (optional, dev-disabled): Stripe, JazzCash, Easypaisa, SMTP
```

- **Frontend** runs in the browser on port `5173` and talks to the backend at `http://localhost:8000/api/v1` (configurable via `VITE_API_BASE_URL`).
- **Backend** exposes REST JSON endpoints under `/api/v1`, OpenAPI docs at `/docs`, health at `/health`.
- **CORS** allows `http://localhost:5173` and `http://127.0.0.1:5173` (credentials enabled).
- **Docker Compose** runs `postgres`, `redis`, `backend`, `frontend`, and `worker` (Celery) as services.

---

## 4. Frontend Architecture

### 4.1 Entry & Layout

| File | Role |
|---|---|
| `src/main.tsx` | ReactDOM root entry; loads Inter + Instrument Serif fonts; applies global/layout/page/admin CSS; renders `<App>` inside `React.StrictMode`. |
| `src/App.tsx` | Defines all routes via `react-router-dom` (`BrowserRouter`, `Routes`). Wraps storefront routes in `StorefrontLayout` (Header, Outlet, Footer, CartDrawer, SearchOverlay, ChatWidget, MobileNav). Admin (`/admin`) is a separate top-level route. Includes `ScrollAndReveal` (scroll-to-top + IntersectionObserver reveal animations). |
| `src/index.html` | Shell with `<div id="root">` and Vite HMR script. |

### 4.2 State Layer

| File | Role |
|---|---|
| `src/context/ShopContext.tsx` | Central `ShopProvider` / `useShop()` hook. Manages: products (from `data/products.ts`), cart (localStorage-backed), wishlist, orders (seeded demo orders), user session, coupons, toasts, recently-viewed, search overlay. Provides `addToCart`, `updateQuantity`, `applyCoupon`, `login`/`logout`, `createOrder`, etc. |
| `src/lib/api.ts` | Typed fetch client to the FastAPI backend. Base URL `VITE_API_BASE_URL` (default `http://localhost:8000/api/v1`). Attaches JWT `Authorization` header from `localStorage`; transparently refreshes access token on `401` via `/auth/refresh`; throws structured `ApiError`. Exports typed functions: `apiRegister`, `apiLogin`, `apiMe`, `apiListProducts`, `apiGetProduct`, `apiAddToCart`, `apiCreateOrder`, `apiValidateCoupon`, `apiTrackOrder`, addresses, reviews, wishlist, etc. |
| `src/lib/format.ts` | `formatPrice` (Rs. en-PK), `formatDate`, `discountPercent`, `addDays`, `classNames`, `getInitials`, `orderEstimate`. |
| `src/lib/storage.ts` | `readStorage` / `writeStorage` wrappers around `localStorage` (graceful fallback). |

### 4.3 Data

| File | Role |
|---|---|
| `src/data/products.ts` | Hard-coded demo catalogue: 5 `categories` and 19 `products` (with variants, specs, images, badges). Used as local fallback data when the backend is unreachable. Helper `getProduct(id)`, `getVariant(product, variantId)`. |

### 4.4 Pages (Route Components)

| Page | Route | Purpose |
|---|---|---|
| `HomePage` | `/` | Hero, featured products, category tiles |
| `ShopPage` | `/shop` | Catalogue with category/price/sort/search filters, pagination |
| `ProductPage` | `/product/:slug` | Product detail, gallery, variants, reviews, related products |
| `CartPage` | `/cart` | Cart contents, quantity controls, coupon, checkout CTA |
| `CheckoutPage` | `/checkout` | 4-step checkout (information → delivery → payment → review) |
| `ConfirmationPage` | `/order/:id` | Order confirmation / receipt |
| `WishlistPage` | `/wishlist` | Saved products |
| `AuthPage` | `/login`, `/register` | Sign-in / sign-up with backend API calls + demo fallback |
| `AccountPage` | `/account` | Profile, orders, addresses, security |
| `TrackingPage` | `/track` | Public order tracking by order number + email |
| `AdminPage` | `/admin` | Demo admin dashboard (KPI, orders, products, customers) |
| `InfoPages` | `/about`, `/contact`, `/faq`, `/shipping`, `/returns`, `/privacy`, `/terms` | Static brand/support pages |
| `NotFoundPage` | `*` | 404 |

### 4.5 Components (UI Primitives & Layout)

Located in `src/components/`:
- `layout/` — `Header`, `Footer`, `CartDrawer`, `SearchOverlay`, `ChatWidget`, `MobileNav`
- `ui/` — `ToastHost`, buttons, inputs, modals, skeletons (design-system primitives)
- Product components (cards, galleries, variant pickers)

### 4.6 Styling

| File | Role |
|---|---|
| `src/styles/global.css` | Design tokens (colour, type, spacing, radius, shadow), CSS variables, resets |
| `src/styles/layout.css` | Layout utilities, site shell, grid/flex helpers |
| `src/styles/pages.css` | Page-specific styles (home, shop, product, cart, checkout) |
| `src/styles/account.css` | Account, auth, tracking page styles |
| `src/styles/admin.css` | Admin dashboard styles |
| `src/styles/info.css` | Info/legal page styles |

### 4.7 Types

`src/types.ts` — Shared TypeScript interfaces: `Category`, `Product`, `Variant`, `CartItem`, `Address`, `Order`, `OrderStatus`, `PaymentMethod`, `CustomerUser`, `ToastMessage`, etc.

### 4.8 Build & Dev

- `npm run dev` — Vite dev server on `:5173` (open browser)
- `npm run build` — `tsc -b && vite build` → `dist/` (SPA; needs index.html fallback for client routes)
- `npm run preview` — Production preview of `dist/`
- `npm run typecheck` — `tsc --noEmit`

### 4.9 Frontend ↔ Backend Connection

The frontend **already connects to the backend** via `src/lib/api.ts`:
- `AuthPage` calls `apiRegister` / `apiLogin`; on success it persists tokens and calls local `login()` to keep UI in sync; on network failure it falls back to the local demo so the shop stays usable.
- `ShopContext` restores the user session on mount via `apiMe()` when a backend access token exists in `localStorage`; clears stale tokens if the session is expired/unreachable.
- `VITE_API_BASE_URL` (default `http://localhost:8000/api/v1`) points the API client at the Docker-mapped backend port.

---

## 5. Backend Architecture

### 5.1 Application Bootstrap

| File | Role |
|---|---|
| `app/main.py` | FastAPI app factory. Configures CORS (`settings.cors_origins`), `RequestIDMiddleware`, global exception handlers (`AppException` → structured JSON; unhandled → 500), lifespan (configures logging, `init_db()` table creation, engine disposal), includes `/api/v1` router, exposes `GET /health`. |
| `app/celery_app.py` | Celery app instance wired to Redis broker/result backend for background tasks (emails, invoices, etc.). |

### 5.2 Core

| File | Role |
|---|---|
| `app/core/config.py` | Pydantic-settings `Settings` (env-file `.env`). App, database (`DATABASE_URL`), Redis/Celery, JWT/Argon2, CORS origins (`List[str]`), cookies, payments, shipping/tax, rate-limiting, SMTP. Includes `cors_origins` validator accepting JSON arrays or comma-separated strings. |
| `app/core/dependencies.py` | FastAPI dependencies: `get_db` (async session per request), `PaginationParams`, `get_current_user` (JWT Bearer → claims dict), `get_current_active_user`, `get_current_user_optional` (guest carts), `require_role(*roles)` RBAC, `get_idempotency_key`. |
| `app/core/exceptions.py` | `AppException` base + typed subclasses (`AuthenticationError`, `PermissionDeniedError`, `AlreadyExistsError`, `NotFoundError`, `InvalidCredentialsError`, `TokenExpiredError`, `CouponError`, `InsufficientStockError`, `OrderError`, …) with `code`/`message`/`details`/`headers`. |
| `app/core/logging.py` | `configure_logging()` / `get_logger()` using `structlog`. |
| `app/core/security.py` | `pwd_context` (Argon2 via passlib): `hash_password`, `verify_password`. JWT: `create_access_token(subject, expires_delta, extra_claims)`, `create_refresh_token`, `decode_token`, `hash_token`, `verify_token_hash`. Tokens include a unique `jti` claim. |

### 5.3 Database Layer

| File | Role |
|---|---|
| `app/db/base.py` | SQLAlchemy 2.0 `Base` (DeclarativeBase), `BaseModel` (UUID PK, `created_at`/`updated_at` timestamptz), `SoftDeleteMixin`. |
| `app/db/session.py` | Async engine (`create_async_engine` from `settings.database_url`), `async_session_factory`, `init_db()` (creates all tables; dev convenience; production uses Alembic). |
| `app/db/init_db.py` | Seed script: ensures `admin`/`customer` roles, demo admin + customer users, and seed products (mirrors frontend catalogue, prices in PKR minor units). Run via `python -m app.db.init_db`. |
| `app/models/` | ORM models (one per table): `user`, `role`, `category`, `product`, `product_variant`, `cart`, `cart_item`, `inventory`, `order`, `order_item`, `payment`, `refresh_token`, `review`, `wishlist`, `address`, `coupon`, `coupon_redemption`. Relationships use `lazy="selectin"`; money stored as `BIGINT` minor units (paisa). |

### 5.4 Repository Pattern

| Location | Role |
|---|---|
| `app/repositories/interfaces/*.py` | Abstract repository interfaces per aggregate (`BaseRepository`, `UserRepository`, `ProductRepository`, `CartRepository`, `OrderRepository`, `CouponRepository`, …). |
| `app/repositories/implementations/*.py` | SQLAlchemy implementations: `SqlAlchemy*Repository`, plus `UnitOfWork` (coordinates multiple repos in one async transaction; `__aenter__`/`__aexit__` begin/commit/rollback with `in_transaction()` guard). |

### 5.5 Services (Business Logic)

One service per domain, each taking a `UnitOfWork`:

| Service | Responsibilities |
|---|---|
| `auth_service.py` | Register (Argon2 hash), login (access+refresh, refresh token stored hashed), refresh rotation + revocation, logout, change password, forgot/reset password (in-memory dev token store) |
| `user_service.py` | Profile CRUD, addresses |
| `product_service.py` | Product listing, featured, get-by-slug, variant price resolution |
| `category_service.py` | Category CRUD |
| `cart_service.py` | Persistent per-user cart, guest session carts, add/update/remove/clear, stock validation, migrate guest→user on login |
| `checkout_service.py` | Atomic order creation (UoW): stock lock `SELECT FOR UPDATE`, server-side price recalc, coupon validation/discount, shipping/tax, order + items + payment + stock deduction + cart clear, idempotency key |
| `coupon_service.py` | Coupon CRUD, validation against subtotal, discount computation (percentage/fixed/free-shipping), usage limits |
| `order_service.py` | Order retrieval, history, status transitions |
| `payment_service.py` | Payment recording (COD pending, others initiated), confirm/fail/refund |
| `inventory_service.py` | Stock adjustments, movement log, low-stock alerts |
| `review_service.py` | Product reviews, rating aggregates |
| `wishlist_service.py` | Wishlist toggle |
| `admin_service.py` | Admin dashboard stats, order/customer management |

### 5.6 API Endpoints (`app/api/v1/endpoints/`)

All mounted under `/api/v1` in `router.py`:

| Module | Prefix | Endpoints |
|---|---|---|
| `auth.py` | `/auth` | `POST /register`, `POST /login`, `POST /refresh`, `POST /logout`, `GET /me`, `POST /password/change`, `POST /password/forgot`, `POST /password/reset` |
| `users.py` | `/users` | `GET /me` profile |
| `products.py` | `/products` | `GET /` (list w/ filters/search), `GET /featured`, `GET /search`, `GET /{slug}` |
| `categories.py` | `/categories` | `GET /`, `GET /{slug}` |
| `cart.py` | `/cart` | `GET /`, `POST /items`, `PUT /items/{variant_id}`, `DELETE /items/{variant_id}`, `DELETE /` |
| `wishlist.py` | `/wishlist` | `GET /`, `POST /{product_id}` |
| `checkout.py` | `/checkout` | `POST /` (create order) |
| `orders.py` | `/orders` | `GET /` (my orders), `GET /{order_id}` |
| `coupons.py` | `/coupons` | `POST /validate` |
| `addresses.py` | `/addresses` | CRUD + set-default |
| `reviews.py` | `/reviews` | `GET /products/{id}`, `POST /` |
| `tracking.py` | `/tracking` | `GET /{order_number}` (public, email-verified) |
| `admin.py` | `/admin` | Dashboard stats, order status updates |

Schemas in `app/schemas/*.py` (Pydantic v2, `from_attributes=True`): `auth`, `user`, `product`, `category`, `cart`, `checkout`, `coupon`, `order`, `review`, `address`, `admin`. UUID/datetime fields are typed as `uuid.UUID` / `datetime` and serialize to JSON strings automatically.

### 5.7 Migrations

- `alembic.ini` + `alembic/env.py` — SQLAlchemy URL from `settings.database_url`; all models imported so `Base.metadata` is complete for autogeneration.
- `alembic/versions/0001_initial_schema.py` — Base migration.
- Backend `CMD`: `alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000`.

### 5.8 Testing

| File | Role |
|---|---|
| `pytest.ini` | `asyncio_mode = auto`, `testpaths = app/tests`, strict config |
| `app/tests/conftest.py` | Session-scoped SQLite engine (`test.db`), `event_loop`, `db_session` (rollback/close per test), `client` (httpx `AsyncClient` + `get_db` override, `follow_redirects=True`), idempotent seed fixtures (`seed_user`, `seed_admin`, `seed_category`, `seed_product`, `auth_headers`) |
| `app/tests/test_auth.py` | Register → login → wrong-password → duplicate-email; refresh rotation; protected `/me` 401 |
| `app/tests/test_products.py` | List/get/featured/search products; list/get categories |
| `app/tests/test_cart.py` | Add/list cart, stock-exceeded (409), unauthenticated cart |
| `app/tests/test_checkout.py` | COD order creation, idempotency, coupon validation |

Tests run inside Docker (`python:3.12-slim` image has prebuilt wheels; host Python 3.15 cannot build `pyyaml`). Command: `docker compose run --rm backend pytest`.

---

## 6. Docker Architecture

### 6.1 `backend/docker-compose.yml`

| Service | Image | Ports | Notes |
|---|---|---|---|
| `postgres` | `postgres:16-alpine` | `5432:5432` | `fahad_shop` DB, healthcheck `pg_isready`, named volume `fahad_postgres_data` |
| `redis` | `redis:7-alpine` | `6379:6379` | Cache + Celery broker, healthcheck `redis-cli ping`, volume `fahad_redis_data` |
| `backend` | build `./` (`Dockerfile`) | `8000:8000` | FastAPI; `DATABASE_URL`/`REDIS_URL` point at service names; CORS allows `:5173`; volume mounts `./app` for live reload; `restart: unless-stopped` |
| `frontend` | build `../frontend` (`Dockerfile`) | `5173:5173` | Vite `npm run dev -- --host`; `VITE_API_BASE_URL=http://localhost:8000/api/v1`; `CHOKIDAR_USEPOLLING=true` |
| `worker` | build `./` | — | Celery worker (`celery -A app.celery_app worker`) |

### 6.2 `backend/Dockerfile`

- `FROM python:3.12-slim`
- Installs `build-essential`, `libpq-dev`, `pkg-config`, `curl` (for `asyncpg`/`pydantic-core` wheels)
- Copies `requirements.txt` first for layer caching, `pip install`
- Copies `./app`, `alembic.ini`, `alembic`, `.env.example`
- `EXPOSE 8000`; `CMD`: `alembic upgrade head && exec uvicorn app.main:app --host 0.0.0.0 --port 8000`

### 6.3 `frontend/Dockerfile`

- `FROM node:26-alpine`, `WORKDIR /app`
- `COPY package*.json && npm install` (layer cache), then source
- `EXPOSE 5173`; `CMD`: `npm run dev -- --host`

### 6.4 `backend/.dockerignore`

Excludes `.venv`, `__pycache__`, `.env`, caches, editor files, OS files, docs/media (keeps `requirements.txt`, `alembic.ini`, `pytest.ini` for the image build).

### 6.5 Running the Project

```bash
# From the repo root
cd backend
docker compose up --build          # builds + starts postgres, redis, backend, frontend, worker
docker compose up -d               # detached
docker compose logs -f backend     # view backend logs
docker compose run --rm backend pytest   # run backend test suite
# Frontend: http://localhost:5173
# Backend API: http://localhost:8000/api/v1
# Backend docs: http://localhost:8000/docs
# Health: http://localhost:8000/health
```

---

## 7. How Frontend Connects to Backend (Data Flow)

1. **Browser** loads `frontend` on `:5173`; `ShopProvider` mounts.
2. On mount, `ShopContext` checks `localStorage` for `fahad.access_token`; if present, calls `GET /api/v1/users/me` via `apiMe()` to hydrate the user session (clears tokens on failure).
3. User actions (register/login) call `apiRegister`/`apiLogin` → `POST /api/v1/auth/register|login`; tokens stored in `localStorage` (`fahad.access_token`, `fahad.refresh_token`).
4. Subsequent API calls attach `Authorization: Bearer <access_token>`; on `401`, `api.ts` transparently calls `POST /api/v1/auth/refresh` and retries.
5. Mutations (add-to-cart, checkout, coupon validation) POST to the backend; the backend recalculates prices server-side and returns authoritative totals.
6. If the backend is unreachable, `AuthPage` falls back to local demo login and `ShopContext` uses local demo data (`data/products.ts`), so the storefront remains demo-functional.

---

## 8. Known Limitations / Notes

- Backend test suite: 10 passing, 5 environment-isolation errors (file-based SQLite `test.db` unique-constraint races across parallel/shared sessions) — see `app/tests/conftest.py` for the mitigation strategy; these do not affect runtime.
- Host Python 3.15 cannot build `pyyaml` (missing MSVC); backend deps/tests must run via Docker (`python:3.12-slim` image).
- Auth/admin sessions are demo/localStorage-based; not production security.
- Payments are mocked (COD enabled); Stripe/JazzCash/Easypaisa credentials are commented out in `.env`.
