# Fahad Shop — Product Requirements Document (PRD)

**Version:** 1.0 | **Status:** Draft | **Project type:** Testing / learning project (production-grade architecture)

---

## 1. Overview

**Fahad Shop** is a full-featured e-commerce web platform where customers browse products, manage a cart and wishlist, pay through multiple payment methods, and track orders. Admins manage catalog, inventory, orders, coupons and analytics.

### 1.1 Goals
- Deliver a complete, advanced e-commerce experience end to end.
- Support multiple payment methods (card, wallets, Cash on Delivery).
- Provide a clean admin panel for store operations.
- Serve as a realistic test project covering auth, payments, search, emails, and background jobs.

### 1.2 Non-Goals (v1)
- Multi-vendor marketplace
- Native mobile apps
- Multi-warehouse logistics

### 1.3 Tech Stack (fixed)
| Layer | Choice |
|---|---|
| Frontend | React + Vite (TypeScript) |
| Backend | Python (FastAPI) |
| Database | PostgreSQL |
| Cache / Queue | Redis + Celery |

---

## 2. Target Users & Personas

| Persona | Description | Key Needs |
|---|---|---|
| **Guest** | Visitor, not logged in | Browse, search, add to cart, guest checkout |
| **Customer** | Registered buyer | Orders, wishlist, addresses, reviews, returns |
| **Admin** | Store owner | Catalog, orders, customers, coupons, reports |
| **Support Staff** | Limited admin | View orders, handle returns/refunds |

---

## 3. Features & Requirements

Priority: **P0** = must have, **P1** = should have, **P2** = nice to have.

### 3.1 Authentication & Accounts
| ID | Requirement | Priority |
|---|---|---|
| AUTH-1 | Register / login with email + password | P0 |
| AUTH-2 | Email verification and password reset | P0 |
| AUTH-3 | JWT access + refresh tokens (httpOnly cookie) | P0 |
| AUTH-4 | Social login (Google) | P1 |
| AUTH-5 | Role-based access (customer, staff, admin) | P0 |
| AUTH-6 | Profile management, multiple saved addresses | P0 |
| AUTH-7 | Two-factor auth for admin (TOTP) | P2 |

### 3.2 Catalog & Search
| ID | Requirement | Priority |
|---|---|---|
| CAT-1 | Categories (nested), brands, tags | P0 |
| CAT-2 | Product with variants (size, color), multiple images | P0 |
| CAT-3 | Product listing with pagination, sort, filters (price, brand, rating, availability) | P0 |
| CAT-4 | Full-text search with autosuggest | P1 |
| CAT-5 | Product detail page with specs, reviews, related products | P0 |
| CAT-6 | Recently viewed, recommendations | P2 |

### 3.3 Cart & Wishlist
| ID | Requirement | Priority |
|---|---|---|
| CART-1 | Guest cart (local) merged into user cart on login | P0 |
| CART-2 | Update quantity, remove, stock validation | P0 |
| CART-3 | Apply coupon code | P0 |
| CART-4 | Wishlist add/remove, move to cart | P1 |

### 3.4 Checkout & Payments
| ID | Requirement | Priority |
|---|---|---|
| PAY-1 | Multi-step checkout: address → shipping → payment → review | P0 |
| PAY-2 | Card payments via Stripe (3-D Secure) | P0 |
| PAY-3 | Cash on Delivery | P0 |
| PAY-4 | Local wallets: JazzCash, Easypaisa | P1 |
| PAY-5 | Bank transfer with manual proof upload and admin approval | P1 |
| PAY-6 | Webhook-based payment confirmation (idempotent) | P0 |
| PAY-7 | Refunds (full / partial) from admin | P0 |
| PAY-8 | Tax and shipping fee calculation | P0 |
| PAY-9 | Invoice PDF generation and email | P1 |

### 3.5 Orders
| ID | Requirement | Priority |
|---|---|---|
| ORD-1 | Order history and detail with status timeline | P0 |
| ORD-2 | Statuses: pending, paid, processing, shipped, delivered, cancelled, refunded | P0 |
| ORD-3 | Cancel order (before shipping) | P0 |
| ORD-4 | Return / refund request flow | P1 |
| ORD-5 | Tracking number and courier link | P1 |
| ORD-6 | Email/notification on every status change | P0 |

### 3.6 Reviews & Ratings
| ID | Requirement | Priority |
|---|---|---|
| REV-1 | Verified purchasers can rate (1–5) and review | P1 |
| REV-2 | Admin moderation | P1 |

### 3.7 Admin Panel
| ID | Requirement | Priority |
|---|---|---|
| ADM-1 | Dashboard: revenue, orders, top products, low stock | P0 |
| ADM-2 | CRUD for products, variants, categories, brands | P0 |
| ADM-3 | Inventory management with low-stock alerts | P0 |
| ADM-4 | Order management, status updates, refunds | P0 |
| ADM-5 | Customer list and details | P1 |
| ADM-6 | Coupons and promotions | P0 |
| ADM-7 | Banners / homepage content management | P1 |
| ADM-8 | Reports export (CSV) | P1 |
| ADM-9 | Audit log of admin actions | P2 |

### 3.8 Marketing & Misc
- Coupons (percentage / fixed / free shipping, usage limits, expiry) — P0
- Newsletter signup — P2
- SEO: meta tags, sitemap, clean URLs — P1
- Dark mode and responsive design — P1
- Multi-currency and i18n (EN/UR) — P2

### 3.9 AI Chatbot Assistant ("Fahad Assistant")
An in-site chat widget that assists every user (guest and logged in) throughout their journey.

| ID | Requirement | Priority |
|---|---|---|
| BOT-1 | Floating chat widget on all storefront pages, with streaming replies | P0 |
| BOT-2 | Product discovery: answer questions, recommend products, compare items (grounded in live catalog data) | P0 |
| BOT-3 | Order help: track order status, cancellation and return policy (requires login for order data) | P0 |
| BOT-4 | Cart assistance: add to cart / apply coupon via chat actions (user confirms) | P1 |
| BOT-5 | FAQ / policy answers (shipping, payments, returns) via retrieval over store content | P0 |
| BOT-6 | Human handoff: create a support ticket when the bot cannot help | P1 |
| BOT-7 | Conversation history stored per user/session; users can clear it | P1 |
| BOT-8 | Guardrails: never expose other users' data, no price/discount invention, rate limited, PII redaction in logs | P0 |
| BOT-9 | Admin view: chat transcripts, unresolved questions, feedback (thumbs up/down) | P2 |
| BOT-10 | LLM provider is swappable (provider abstraction, default Anthropic Claude API) | P0 |

---

## 4. Non-Functional Requirements

| Area | Requirement |
|---|---|
| Code design | The entire codebase (frontend and backend) must follow **SOLID** principles: single-responsibility modules, extension via interfaces (payment providers, shipping, notifications, LLM), dependency injection, no god classes. Enforced via code review checklist and architecture tests. |
| Performance | LCP < 2.5s on 4G; API p95 < 300 ms for reads |
| Security | OWASP Top 10, HTTPS only, hashed passwords (argon2), rate limiting, CSRF/XSS protection |
| Payments compliance | No card data stored (Stripe tokenization), PCI SAQ-A scope |
| Availability | 99.5% target |
| Scalability | Stateless API, horizontally scalable |
| Accessibility | WCAG 2.1 AA |
| Observability | Structured logs, error tracking (Sentry), health checks |
| Privacy | Account data export and deletion |

---

## 5. Success Metrics
- Checkout conversion rate
- Cart abandonment rate
- Payment success rate per method
- Average page load time
- Order fulfilment time
- Test coverage ≥ 80% on backend core flows

---

## 6. Release Plan
| Phase | Scope |
|---|---|
| **MVP** | Auth, catalog, cart, checkout (Stripe + COD), orders, basic admin |
| **v1.0** | Wallets, reviews, coupons, emails, invoices, search, full admin |
| **v1.1** | Returns, social login, reports, 2FA, i18n |

---

## 7. Assumptions & Open Questions
- Default currency is PKR (configurable); default country is Pakistan.
- JazzCash/Easypaisa require merchant accounts; sandbox used for testing.
- Shipping rates: flat + weight-based initially; courier API integration later.
- Open: tax rules, return window length, guest checkout allowed? (assumed yes).
