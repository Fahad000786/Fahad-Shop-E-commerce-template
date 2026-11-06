# Fahad Shop — Technical Requirements Document (TRD)

**Version:** 1.0 | **Companion to:** PRD.md

---

## 1. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, TypeScript, React Router, TanStack Query, Zustand, React Hook Form + Zod, Tailwind CSS |
| Backend | Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2.0 (async), Alembic |
| Database | PostgreSQL 16 |
| Cache / Broker | Redis 7 |
| Background jobs | Celery (or ARQ) + Celery Beat |
| Search | PostgreSQL full-text + trigram (v1); Meilisearch optional (later) |
| Payments | Stripe, JazzCash, Easypaisa, COD, Bank transfer |
| Chatbot | LLM via provider abstraction (default: Anthropic Claude API), pgvector for FAQ retrieval |
| File storage | S3-compatible (MinIO locally) |
| Email | SMTP / SendGrid via provider abstraction |
| Infra | Docker, Docker Compose, Nginx, GitHub Actions CI/CD |
| Testing | Pytest, Vitest, React Testing Library, Playwright (E2E) |
| Observability | Sentry, Prometheus + Grafana, structured JSON logs |

---

## 2. System Architecture

```
┌────────────┐      HTTPS       ┌─────────┐      ┌──────────────────────┐
│ React/Vite │ ───────────────► │  Nginx  │ ───► │ FastAPI (REST + SSE) │
│   SPA      │ ◄─────────────── │ (proxy) │      └──────────┬───────────┘
└────────────┘                  └─────────┘                 │
                                                            ▼
        ┌──────────────┬────────────────┬──────────────┬─────────────┐
        │ PostgreSQL   │ Redis (cache,  │ Celery       │ S3 / MinIO  │
        │ (+pgvector)  │ rate-limit,    │ workers      │ (images,    │
        │              │ queue)         │ (email, PDF, │ invoices)   │
        └──────────────┴────────────────┤ webhooks)    └─────────────┘
                                        └──────┬───────┘
                       External: Stripe · JazzCash · Easypaisa · LLM API · SMTP
```

Style: **modular monolith** with clean (hexagonal) architecture. Modules can later be split into services without rewrites.

---

## 3. SOLID Principles — Mandatory Design Rules

### 3.1 Backend layering
```
API (routers) → Application (use cases/services) → Domain (entities, rules) ← Infrastructure (DB, gateways)
```
Dependencies point **inward** only. Domain has zero framework imports.

### 3.2 How each principle is applied

| Principle | Rule | Concrete application in Fahad Shop |
|---|---|---|
| **S** — Single Responsibility | One reason to change per class/module/component | Routers only handle HTTP; services hold business logic; repositories only do persistence; `PriceCalculator`, `TaxCalculator`, `InventoryService`, `OrderService` are separate. Frontend: components render, hooks fetch/manage state, API clients only call HTTP. |
| **O** — Open/Closed | Extend by adding, not editing | New payment method = new class implementing `PaymentGateway`, registered in a factory/registry; no `if method == ...` chains. Same for `ShippingProvider`, `NotificationChannel`, `CouponRule`, `LLMProvider`, `ChatTool`. |
| **L** — Liskov Substitution | Implementations must be interchangeable | Any `PaymentGateway` must honour the same contract (`create_payment`, `confirm`, `refund`, `parse_webhook`) with the same return types and error semantics. Contract tests run against every implementation (Stripe, JazzCash, COD, fake). |
| **I** — Interface Segregation | Small, focused interfaces | Split `Repository` into `Reader`/`Writer` where needed; `Refundable` is a separate protocol so COD (no online refund) doesn't implement unused methods; frontend props are minimal and specific. |
| **D** — Dependency Inversion | Depend on abstractions | Services receive interfaces via constructor injection (FastAPI `Depends` + a composition root). Domain defines `ProductRepository`, `PaymentGateway`, `EmailSender`, `LLMClient` as `Protocol`/ABC; infrastructure implements them. Tests inject fakes. |

### 3.3 Example contract (Python)
```python
from typing import Protocol

class PaymentGateway(Protocol):
    name: str
    async def create_payment(self, order: OrderDTO) -> PaymentIntentResult: ...
    async def parse_webhook(self, headers: dict, body: bytes) -> PaymentEvent: ...

class Refundable(Protocol):
    async def refund(self, payment_id: str, amount: Money) -> RefundResult: ...

class PaymentGatewayRegistry:
    def __init__(self, gateways: list[PaymentGateway]):
        self._by_name = {g.name: g for g in gateways}
    def get(self, name: str) -> PaymentGateway:
        return self._by_name[name]          # adding a gateway never edits this class
```

### 3.4 Frontend SOLID
- **Feature-based structure**: `features/<feature>/{components,hooks,api,types}`.
- **SRP**: presentational components vs container hooks (`useCart`, `useCheckout`).
- **OCP**: checkout payment step renders from a **payment method registry** (`{ id, label, Component }`); adding a method adds one entry.
- **DIP**: components depend on hooks/services via context (`ApiClientProvider`), not on `fetch`/axios directly.
- **ISP**: small prop interfaces; no passing entire objects when two fields are needed.

### 3.5 Enforcement
- Architecture tests (`import-linter` for Python, `eslint-plugin-boundaries` for TS) block illegal dependencies.
- Code-review checklist with a SOLID section.
- Contract tests for every interface with multiple implementations.
- Max function length / cyclomatic complexity limits via Ruff + ESLint.

---

## 4. Backend Project Structure

```
backend/
├── app/
│   ├── main.py                    # app factory
│   ├── container.py               # composition root (DI wiring)
│   ├── core/                      # config, security, logging, exceptions
│   ├── shared/                    # Money, Result, base entities, events
│   ├── modules/
│   │   ├── auth/        {api, application, domain, infrastructure}
│   │   ├── catalog/     {api, application, domain, infrastructure}
│   │   ├── cart/
│   │   ├── orders/
│   │   ├── payments/
│   │   │   ├── domain/gateway.py          # PaymentGateway protocol
│   │   │   └── infrastructure/{stripe_gateway,jazzcash_gateway,easypaisa_gateway,cod_gateway}.py
│   │   ├── shipping/
│   │   ├── coupons/
│   │   ├── reviews/
│   │   ├── notifications/
│   │   ├── chatbot/
│   │   │   ├── domain/{llm_client.py, chat_tool.py}
│   │   │   ├── application/{chat_service.py, tools/}
│   │   │   └── infrastructure/{anthropic_client.py, vector_store.py}
│   │   └── admin/
│   └── workers/                   # Celery tasks
├── migrations/                    # Alembic
├── tests/{unit,integration,contract,e2e}
└── pyproject.toml
```

## 5. Frontend Project Structure

```
frontend/src/
├── app/            # providers, router, store setup
├── shared/         # ui kit, hooks, utils, api client
├── features/
│   ├── auth/ catalog/ cart/ checkout/ orders/ wishlist/ reviews/
│   ├── chatbot/    # ChatWidget, useChat (SSE), message components
│   └── admin/
├── pages/
└── main.tsx
```

---

## 6. API Design

- REST, JSON, versioned: `/api/v1/...`; OpenAPI auto-generated by FastAPI.
- Auth: short-lived JWT access token + rotating refresh token in httpOnly, Secure, SameSite cookie.
- Pagination: cursor or `page/limit`; filtering via query params.
- Errors: RFC 7807 problem+json.
- Idempotency: `Idempotency-Key` header on order creation and payment endpoints.
- Rate limiting: Redis token bucket (stricter on auth and chatbot).

### 6.1 Main endpoints (summary)
| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register, /login, /refresh, /logout, /verify-email, /forgot-password, /reset-password` |
| Catalog | `GET /products, /products/{slug}, /categories, /brands, /search?q=` |
| Cart | `GET/PUT/DELETE /cart`, `POST /cart/items`, `POST /cart/coupon` |
| Checkout | `POST /checkout/quote`, `POST /orders` |
| Payments | `POST /payments/{method}/create`, `POST /payments/webhooks/{provider}` |
| Orders | `GET /orders, /orders/{id}`, `POST /orders/{id}/cancel, /return` |
| Reviews | `GET/POST /products/{id}/reviews` |
| Wishlist | `GET/POST/DELETE /wishlist` |
| Chatbot | `POST /chat/messages` (SSE stream), `GET /chat/conversations`, `DELETE /chat/conversations/{id}`, `POST /chat/feedback`, `POST /chat/handoff` |
| Admin | `/admin/products, /orders, /customers, /coupons, /reports, /chat-transcripts` |

---

## 7. Payment Integration Design

1. Client requests quote → server computes totals (server is source of truth).
2. `POST /orders` creates order in `pending` with reserved stock.
3. `POST /payments/{method}/create` → gateway from registry returns client secret / redirect URL.
4. Provider webhook → signature verified → idempotent handler updates payment + order → emits `OrderPaid` event.
5. Event handlers (decoupled): send email, generate invoice, decrement stock, notify admin.
6. Unpaid orders auto-expire (Celery Beat) and release stock.

Security: no card data touches our servers; webhook signature validation; amounts re-verified server-side; all money stored as integer minor units.

---

## 8. Chatbot Technical Design

### 8.1 Components
| Component | Responsibility (SRP) |
|---|---|
| `ChatService` | Orchestrates a conversation turn |
| `LLMClient` (interface) | `stream(messages, tools)`; `AnthropicClient` is one implementation |
| `ChatTool` (interface) | Single capability callable by the model |
| `ToolRegistry` | Registers tools (OCP: new tool = new class) |
| `KnowledgeRetriever` | Vector search over FAQ/policy content (pgvector) |
| `ConversationRepository` | Persists messages |
| `GuardrailPolicy` | Authorization, PII redaction, rate limits |

### 8.2 Tools exposed to the model
`search_products`, `get_product_details`, `compare_products`, `get_order_status` (auth required), `get_policy_info`, `add_to_cart` (requires user confirmation), `apply_coupon`, `create_support_ticket`.

### 8.3 Flow
```
User message → GuardrailPolicy → ChatService → build context (history + retrieved FAQ)
  → LLMClient.stream(tools) → tool call? → ToolRegistry executes (user-scoped) → result back to LLM
  → stream tokens to client over SSE → persist conversation
```

### 8.4 Safety rules
- Tools always run with the **authenticated user's identity**; order tools filter by `user_id` in the repository, never by model-supplied IDs alone.
- Prices, stock and discounts come only from tool results, never from model memory.
- Mutating actions require explicit user confirmation in the UI.
- API keys server-side only; prompts and transcripts have PII redacted in logs.
- Per-user and per-IP rate limits; max tokens and tool-call loop limits.

---

## 9. Security Requirements
- Argon2id password hashing; breached-password check (optional).
- CORS allow-list, CSRF protection for cookie auth, strict CSP headers.
- Input validation with Pydantic; parameterized queries only (SQLAlchemy).
- File uploads: type/size validation, virus scan hook, private bucket with signed URLs.
- Secrets in environment / secret manager; never committed.
- Audit logging for admin actions and refunds.
- Dependency scanning (pip-audit, npm audit, Dependabot).

## 10. Performance & Caching
- Redis caching for catalog listings, categories, homepage blocks (cache invalidation on product update events).
- DB indexes on slug, category, price, status, user_id, created_at; GIN index for search.
- Image optimization (WebP, responsive sizes, CDN).
- Frontend: route-level code splitting, lazy images, TanStack Query caching, prefetch on hover.

## 11. Testing Strategy
| Level | Tooling | Target |
|---|---|---|
| Unit | Pytest, Vitest | Domain rules, calculators, hooks |
| Contract | Pytest | Every `PaymentGateway`, `LLMClient`, `ShippingProvider` implementation |
| Integration | Pytest + Testcontainers | Repositories, API endpoints |
| E2E | Playwright | Register → browse → cart → checkout → order |
| Chatbot eval | Scripted conversations | Grounding, auth isolation, tool selection |

## 12. DevOps
- Docker Compose services: `frontend`, `api`, `worker`, `beat`, `postgres`, `redis`, `minio`, `mailhog`.
- CI: lint (Ruff, ESLint), type check (mypy, tsc), tests, build images.
- CD: staged deploy (staging → production), DB migrations via Alembic on release.
- Environments: `local`, `staging`, `production`; 12-factor config.

## 13. Environment Variables (sample)
```
DATABASE_URL, REDIS_URL, JWT_SECRET, FRONTEND_URL
STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET
JAZZCASH_MERCHANT_ID, JAZZCASH_PASSWORD, JAZZCASH_INTEGRITY_SALT
EASYPAISA_STORE_ID, EASYPAISA_HASH_KEY
LLM_PROVIDER=anthropic, ANTHROPIC_API_KEY, LLM_MODEL
SMTP_HOST, SMTP_USER, SMTP_PASSWORD
S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, S3_SECRET_KEY
SENTRY_DSN
```
