# Fahad Shop — Implementation Plan

**Companion to:** PRD.md, TRD.md, AppFlow.md, UIUX_Design_Brief.md, Backend_Schema.md

**Stack:** React + Vite (TypeScript) · Python FastAPI · PostgreSQL · Redis · Celery
**Guiding rule:** every phase follows **SOLID** — interfaces first, implementations injected, no god classes.

---

## 1. Phase Overview

| Phase | Name | Duration (solo dev, approx.) | Outcome |
|---|---|---|---|
| 0 | Setup & foundations | 3–4 days | Repo, Docker, CI, skeleton apps |
| 1 | Auth & users | 4–5 days | Register/login, roles, profile |
| 2 | Catalog & search | 6–7 days | Products, categories, filters, search |
| 3 | Cart & wishlist | 3–4 days | Guest + user cart, coupons (basic) |
| 4 | Orders & checkout | 5–6 days | Order creation, stock reservation, addresses, shipping/tax |
| 5 | Payments | 6–8 days | Stripe, COD, JazzCash, Easypaisa, bank transfer, webhooks, refunds |
| 6 | Notifications & invoices | 3 days | Emails, PDF invoices, background jobs |
| 7 | Admin panel | 8–10 days | Dashboard, CRUD, orders, inventory, coupons |
| 8 | Reviews, returns, extras | 4–5 days | Reviews, return flow, banners, SEO |
| 9 | Chatbot assistant | 7–9 days | Chat widget, tools, RAG, guardrails, handoff |
| 10 | Hardening & QA | 5–6 days | Security, performance, E2E, docs |
| 11 | Deployment | 3 days | Staging → production, monitoring |

Total ≈ 8–10 weeks solo; parallelize frontend/backend for a team to shorten.

---

## 2. Phase Details

### Phase 0 — Setup & Foundations
**Tasks**
- [ ] Monorepo: `/backend`, `/frontend`, `/infra`, `/docs` (place the 6 `.md` files in `/docs`)
- [ ] Backend: FastAPI app factory, settings (Pydantic Settings), structured logging, exception handlers, health check
- [ ] Composition root `container.py` for dependency injection
- [ ] Frontend: Vite + React + TS, Tailwind, React Router, TanStack Query, ESLint/Prettier, Vitest
- [ ] Docker Compose: api, frontend, postgres, redis, minio, mailhog
- [ ] Alembic initialized; base migration with extensions
- [ ] CI (GitHub Actions): Ruff, mypy, pytest, ESLint, tsc, Vitest
- [ ] Architecture guards: `import-linter` (Python), `eslint-plugin-boundaries` (TS)
- [ ] Design tokens + base UI kit (Button, Input, Modal, Toast, Skeleton)

**Done when:** `docker compose up` runs everything; CI passes on an empty feature.

### Phase 1 — Auth & Users
**Backend:** `User` entity, `UserRepository`, `PasswordHasher` (interface + Argon2 impl), `TokenService`, `EmailSender` (interface), register/login/refresh/logout/verify/reset endpoints, RBAC dependency, rate limiting.
**Frontend:** auth pages, `AuthProvider`, protected routes, silent refresh, profile + addresses pages.
**Tests:** unit (hasher, token), integration (auth endpoints), E2E (register → verify → login).

### Phase 2 — Catalog & Search
**Backend:** category/brand/product/variant models, `ProductRepository`, `CatalogService`, query object for filters/sort, full-text search + trigram suggest, Redis caching with event-based invalidation, image upload via `StorageService` interface (MinIO/S3 implementation).
**Frontend:** home, listing (filters, sort, pagination), product detail (gallery, variants), search bar with autosuggest.
**Seed:** 50+ sample products.

### Phase 3 — Cart & Wishlist
- Server cart for users, local cart for guests, merge on login.
- `CartService` + `PricingService` (server-side totals) + `CouponRule` strategy interface (percentage, fixed, free shipping — OCP).
- Frontend: mini-cart drawer, cart page, wishlist, optimistic updates.

### Phase 4 — Orders & Checkout
- `CheckoutService.quote()` (items, shipping via `ShippingProvider` interface, tax via `TaxCalculator`).
- Order creation transaction: validate stock → reserve → create order/items → clear cart; idempotency key support.
- Order state machine (explicit allowed transitions) + status history.
- Frontend: multi-step checkout, address management, order confirmation, order history/detail.

### Phase 5 — Payments
**Interfaces first:** `PaymentGateway`, `Refundable`, `WebhookVerifier`; `PaymentGatewayRegistry`.
**Implementations (in order):**
1. `CodGateway` (simplest; validates the abstraction)
2. `StripeGateway` (PaymentIntents, 3DS, webhook, refund)
3. `BankTransferGateway` (proof upload + admin approval)
4. `JazzCashGateway`, `EasypaisaGateway` (sandbox; redirect + callback + hash verification)

**Also:** `webhook_events` idempotency, payment expiry job, refunds, reconciliation script.
**Frontend:** payment method registry (`{id, label, Component}`), Stripe Elements, redirect handling, retry payment.
**Contract tests:** one shared test suite executed against every gateway implementation (plus a fake) to enforce Liskov substitutability.

### Phase 6 — Notifications & Invoices
- Domain events (`OrderPlaced`, `OrderPaid`, `OrderShipped`, …) → handlers (decoupled).
- `NotificationChannel` interface (email now; SMS/WhatsApp later), outbox pattern, Celery workers with retries.
- Jinja email templates; PDF invoice generator (WeasyPrint) behind `InvoiceRenderer` interface.

### Phase 7 — Admin Panel
- Admin layout + RBAC guards; dashboard stats endpoints (cached).
- Product/variant/category/brand CRUD with image uploader; inventory adjustments + movement log + low-stock alerts.
- Orders management (status transitions, tracking, refunds), customers, coupons, banners.
- CSV exports; audit log.

### Phase 8 — Reviews, Returns, Extras
- Verified-purchase reviews + moderation; rating aggregates.
- Return request workflow + refund integration.
- SEO (meta tags, sitemap, structured data), newsletter signup, static pages.

### Phase 9 — Chatbot Assistant
**Step 1 – Abstractions:** `LLMClient`, `ChatTool`, `ToolRegistry`, `KnowledgeRetriever`, `GuardrailPolicy`, `ConversationRepository`.
**Step 2 – Backend:**
- `AnthropicClient` implementing `LLMClient` with streaming (SSE endpoint `POST /chat/messages`).
- Tools: `SearchProductsTool`, `ProductDetailsTool`, `CompareProductsTool`, `OrderStatusTool` (user-scoped), `PolicyInfoTool`, `AddToCartTool` (confirmation), `ApplyCouponTool`, `CreateTicketTool`.
- Knowledge ingestion job: FAQ/policy pages → chunks → embeddings → pgvector.
- Guardrails: auth scoping, rate limits, max tool loops, PII redaction, output checks (no invented prices).
**Step 3 – Frontend:** `ChatLauncher`, `ChatWindow`, `useChat` (SSE parser), rich message components (product cards, order timeline, confirm cards), quick replies, feedback, history.
**Step 4 – Evaluation:** scripted conversation test set (product questions, order tracking isolation, policy grounding, injection attempts); admin transcript view.

**Done when:** bot answers catalog and policy questions with live data, cannot access other users' data, and gracefully falls back when the LLM is unavailable.

### Phase 10 — Hardening & QA
- Security review (OWASP checklist), dependency audit, CSP/CORS/CSRF verification, secrets check.
- Load test (k6/Locust) on listing, search, checkout; fix slow queries (`EXPLAIN ANALYZE`).
- Accessibility audit (axe, keyboard, screen reader), cross-browser/mobile checks.
- Playwright E2E suite: guest purchase, registered purchase per payment method, refund, chatbot flow.
- Coverage gate (≥ 80% backend core), architecture tests green.

### Phase 11 — Deployment
- Production Dockerfiles (multi-stage), Nginx config, TLS.
- Managed Postgres/Redis or VPS compose stack; automated backups + restore drill.
- CI/CD: build → test → push images → deploy staging → manual approval → production; Alembic migrations step.
- Monitoring: Sentry, Prometheus/Grafana dashboards, uptime checks, alerting (payment failures, error rate).
- Runbook and rollback procedure.

---

## 3. SOLID Compliance Checklist (per pull request)

- [ ] **S:** Each new class/module/component has exactly one reason to change.
- [ ] **O:** New behavior added by new implementations/registry entries, not by editing `if/else` chains.
- [ ] **L:** Any new implementation passes the shared contract tests of its interface.
- [ ] **I:** New interfaces are small; no implementation has unused/`NotImplemented` methods.
- [ ] **D:** Dependencies are injected via constructor/context; domain code imports no framework or SDK.
- [ ] Architecture tests (`import-linter`, `eslint-plugin-boundaries`) pass.

---

## 4. Definition of Done (every task)
1. Code follows layering and SOLID checklist.
2. Unit tests + (where relevant) integration/contract tests added and passing.
3. Types clean (mypy / tsc), lint clean.
4. API documented through OpenAPI; schema migrated.
5. UI matches design tokens; keyboard accessible; responsive.
6. Reviewed and merged via PR; CI green.

---

## 5. Milestones & Demo Points

| Milestone | After phase | Demo |
|---|---|---|
| M1 – Browsable store | 2 | Browse, search, view products |
| M2 – Buyable store | 5 | Full checkout with payments |
| M3 – Operable store | 7 | Admin can run the shop |
| M4 – Smart store | 9 | Chatbot assists users |
| M5 – Launch-ready | 11 | Deployed, monitored, tested |

---

## 6. Risks & Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Local gateway (JazzCash/Easypaisa) sandbox access delays | Schedule | Build behind `PaymentGateway`; ship with Stripe + COD first |
| Overselling / race conditions | Revenue, trust | Transactional stock reservation, DB constraints, concurrency tests |
| Chatbot hallucinating prices/policies | Trust | Tool-grounded answers only, retrieval over approved content, evals |
| Chatbot data leakage | Privacy | User-scoped tools, authorization in repository layer, injection tests |
| LLM cost spikes | Budget | Rate limits, token caps, caching FAQs, usage dashboard |
| Scope creep | Delay | Strict P0/P1/P2 prioritization from PRD |
| Over-engineering from SOLID | Velocity | Apply abstractions where variation exists (gateways, providers, tools); keep simple CRUD simple |

---

## 7. Suggested Order of Work for the First Week

1. Day 1: monorepo, Docker Compose, FastAPI + Vite skeletons, CI.
2. Day 2: DI container, config, logging, base UI kit, design tokens.
3. Day 3: Alembic + users table, `PasswordHasher`, `TokenService`.
4. Day 4: auth endpoints + tests.
5. Day 5: auth pages, protected routes, profile; first demo (register/login).

---

## 8. Next Step Options
- Generate the **project scaffold** (folder structure + base configs + Docker Compose).
- Start **Phase 1** code (auth module backend + frontend).
- Produce a **Figma-ready component spec** or **OpenAPI contract** first.
