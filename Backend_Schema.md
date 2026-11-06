# Fahad Shop — Backend Schema

**Database:** PostgreSQL 16 (+ `pgvector`, `pg_trgm`, `citext` extensions)
**ORM / Migrations:** SQLAlchemy 2.0 (async) + Alembic
**Companion to:** TRD.md

---

## 1. Conventions

- Primary keys: `UUID` (`uuid7` / `gen_random_uuid()`).
- Timestamps: `created_at`, `updated_at` (`timestamptz`, UTC).
- **Money:** stored as `BIGINT` in minor units (paisa/cents) + `currency CHAR(3)`; never floats.
- Soft delete (`deleted_at`) on products, users, categories.
- Enums implemented as PostgreSQL enums or constrained `TEXT` (migration-friendly).
- Table names: plural snake_case. Foreign keys indexed.
- Order line items **snapshot** product name, SKU, and price at purchase time.

### SOLID alignment in the data layer
- **SRP:** one repository per aggregate (`ProductRepository`, `OrderRepository`, …); no repository contains business rules.
- **OCP:** payment-specific data lives in `payments.provider_data` (JSONB) so new gateways need no schema change.
- **DIP:** services depend on repository interfaces; SQLAlchemy models stay in `infrastructure`, domain entities are separate plain classes mapped in the repository.

---

## 2. Entity Relationship Overview

```
users ─┬─< addresses
       ├─< refresh_tokens
       ├─1 carts ─< cart_items >─ product_variants
       ├─< wishlists_items >─ products
       ├─< orders ─┬─< order_items >─ product_variants
       │           ├─< order_status_history
       │           ├─< payments ─< refunds
       │           ├─1 shipments
       │           └─< return_requests ─< return_items
       ├─< reviews >─ products
       ├─< chat_conversations ─< chat_messages
       └─< support_tickets

categories ─< products ─< product_variants ─< inventory_movements
brands ─< products ; products ─< product_images ; products >─< tags
coupons ─< coupon_redemptions >─ orders
```

---

## 3. Tables

### 3.1 Identity

**users**
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| email | citext UNIQUE NOT NULL | |
| password_hash | text NULL | NULL for social-only accounts |
| full_name | text NOT NULL | |
| phone | text NULL | |
| role | enum(`customer`,`staff`,`admin`) | default `customer` |
| is_email_verified | bool | default false |
| is_active | bool | default true |
| totp_secret | text NULL | admin 2FA (encrypted) |
| google_id | text UNIQUE NULL | |
| last_login_at | timestamptz NULL | |
| created_at / updated_at / deleted_at | timestamptz | |

**refresh_tokens** — `id`, `user_id FK`, `token_hash UNIQUE`, `expires_at`, `revoked_at NULL`, `user_agent`, `ip`, `created_at`

**email_tokens** — `id`, `user_id FK`, `type enum(verify,reset)`, `token_hash`, `expires_at`, `used_at NULL`

**addresses** — `id`, `user_id FK`, `label`, `recipient_name`, `phone`, `line1`, `line2`, `city`, `state`, `postal_code`, `country CHAR(2)`, `is_default bool`

### 3.2 Catalog

**categories** — `id`, `parent_id FK NULL (self)`, `name`, `slug UNIQUE`, `description`, `image_url`, `position int`, `is_active`

**brands** — `id`, `name`, `slug UNIQUE`, `logo_url`

**products**
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| category_id | FK categories | |
| brand_id | FK brands NULL | |
| name | text | |
| slug | text UNIQUE | |
| description | text | |
| specs | jsonb | key/value specifications |
| status | enum(`draft`,`active`,`archived`) | |
| base_price | bigint | minor units |
| compare_at_price | bigint NULL | for sale display |
| currency | char(3) | default `PKR` |
| tax_class | text | |
| avg_rating | numeric(3,2) | denormalized |
| review_count | int | denormalized |
| seo_title / seo_description | text | |
| search_vector | tsvector | generated; GIN index |
| embedding | vector(1024) NULL | for semantic search/chatbot (optional) |
| created_at / updated_at / deleted_at | timestamptz | |

**product_variants** — `id`, `product_id FK`, `sku UNIQUE`, `name`, `attributes jsonb` (e.g. `{"size":"42","color":"blue"}`), `price_override bigint NULL`, `weight_grams int`, `stock_quantity int`, `reserved_quantity int`, `low_stock_threshold int`, `is_active`

**product_images** — `id`, `product_id FK`, `variant_id FK NULL`, `url`, `alt_text`, `position`

**tags** — `id`, `name UNIQUE`; **product_tags** — `product_id`, `tag_id` (composite PK)

**inventory_movements** — `id`, `variant_id FK`, `delta int`, `reason enum(purchase,sale,reservation,release,adjustment,return)`, `reference_type`, `reference_id`, `created_by FK NULL`, `created_at`

### 3.3 Cart & Wishlist

**carts** — `id`, `user_id FK NULL UNIQUE`, `session_id text NULL`, `coupon_id FK NULL`, `expires_at`, timestamps

**cart_items** — `id`, `cart_id FK`, `variant_id FK`, `quantity int CHECK > 0`, UNIQUE(`cart_id`,`variant_id`)

**wishlist_items** — `user_id FK`, `product_id FK`, `created_at`; PK(`user_id`,`product_id`)

### 3.4 Orders

**orders**
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| order_number | text UNIQUE | human-friendly (e.g. `FS-2026-000123`) |
| user_id | FK users NULL | NULL for guest checkout |
| guest_email | citext NULL | |
| status | enum(`pending`,`paid`,`processing`,`shipped`,`delivered`,`cancelled`,`refunded`) | |
| payment_status | enum(`unpaid`,`paid`,`partially_refunded`,`refunded`,`failed`) | |
| subtotal | bigint | |
| discount_total | bigint | |
| shipping_total | bigint | |
| tax_total | bigint | |
| grand_total | bigint | |
| currency | char(3) | |
| shipping_address | jsonb | snapshot |
| billing_address | jsonb | snapshot |
| coupon_code | text NULL | snapshot |
| payment_method | text | e.g. `stripe`, `cod` |
| notes | text NULL | |
| idempotency_key | text UNIQUE NULL | |
| placed_at / paid_at / cancelled_at | timestamptz | |

**order_items** — `id`, `order_id FK`, `variant_id FK`, `product_name`, `variant_name`, `sku`, `unit_price bigint`, `quantity`, `line_total bigint`, `tax_amount bigint`

**order_status_history** — `id`, `order_id FK`, `from_status`, `to_status`, `changed_by FK NULL`, `note`, `created_at`

**shipments** — `id`, `order_id FK`, `courier`, `tracking_number`, `tracking_url`, `status`, `shipped_at`, `delivered_at`

**return_requests** — `id`, `order_id FK`, `user_id FK`, `status enum(requested,approved,rejected,received,refunded)`, `reason`, `admin_note`, timestamps
**return_items** — `id`, `return_request_id FK`, `order_item_id FK`, `quantity`, `condition`

### 3.5 Payments

**payments**
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| order_id | FK orders | |
| provider | text | `stripe`, `jazzcash`, `easypaisa`, `cod`, `bank_transfer` |
| provider_payment_id | text NULL | gateway reference |
| status | enum(`initiated`,`requires_action`,`processing`,`succeeded`,`failed`,`cancelled`) | |
| amount | bigint | |
| currency | char(3) | |
| provider_data | jsonb | gateway-specific (OCP: no schema change per gateway) |
| proof_url | text NULL | bank transfer receipt |
| failure_reason | text NULL | |
| created_at / updated_at | timestamptz | |

UNIQUE(`provider`, `provider_payment_id`).

**refunds** — `id`, `payment_id FK`, `amount bigint`, `reason`, `status`, `provider_refund_id`, `created_by FK`, `created_at`

**webhook_events** — `id`, `provider`, `event_id`, `payload jsonb`, `processed_at NULL`, `status`; UNIQUE(`provider`,`event_id`) → **idempotent webhooks**

### 3.6 Promotions

**coupons** — `id`, `code citext UNIQUE`, `type enum(percentage,fixed,free_shipping)`, `value bigint`, `min_order_amount bigint NULL`, `max_discount bigint NULL`, `usage_limit int NULL`, `per_user_limit int NULL`, `starts_at`, `expires_at`, `is_active`
**coupon_redemptions** — `id`, `coupon_id FK`, `user_id FK NULL`, `order_id FK`, `discount_amount`, `created_at`

**banners** — `id`, `title`, `image_url`, `link_url`, `position`, `is_active`, `starts_at`, `ends_at`

### 3.7 Reviews

**reviews** — `id`, `product_id FK`, `user_id FK`, `order_item_id FK NULL`, `rating smallint CHECK 1..5`, `title`, `body`, `images jsonb`, `status enum(pending,approved,rejected)`, `created_at`; UNIQUE(`product_id`,`user_id`)

### 3.8 Chatbot

**chat_conversations** — `id`, `user_id FK NULL`, `session_id text NULL`, `title`, `status enum(active,closed,handed_off)`, `created_at`, `updated_at`

**chat_messages**
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| conversation_id | FK | |
| role | enum(`user`,`assistant`,`tool`) | |
| content | text | PII-redacted if configured |
| tool_name | text NULL | |
| tool_payload | jsonb NULL | arguments / results |
| tokens_in / tokens_out | int NULL | cost tracking |
| feedback | smallint NULL | -1 / 1 |
| created_at | timestamptz | |

**knowledge_documents** — `id`, `title`, `source` (faq/policy/page), `url`, `content`, `is_active`, `updated_at`
**knowledge_chunks** — `id`, `document_id FK`, `chunk_index`, `content`, `embedding vector(1024)`; HNSW index on `embedding`

**support_tickets** — `id`, `user_id FK NULL`, `email`, `subject`, `summary`, `conversation_id FK NULL`, `status enum(open,in_progress,resolved,closed)`, `assigned_to FK NULL`, timestamps

### 3.9 System

**notifications_outbox** — `id`, `channel enum(email,sms,push)`, `recipient`, `template`, `payload jsonb`, `status`, `attempts`, `sent_at` (transactional outbox pattern)
**audit_logs** — `id`, `actor_id FK`, `action`, `entity_type`, `entity_id`, `diff jsonb`, `ip`, `created_at`
**settings** — `key PK`, `value jsonb` (tax rates, shipping rules, store info)

---

## 4. Indexes & Constraints (key ones)

```sql
-- Search
CREATE INDEX idx_products_search ON products USING GIN (search_vector);
CREATE INDEX idx_products_name_trgm ON products USING GIN (name gin_trgm_ops);
-- Listing
CREATE INDEX idx_products_category_status ON products (category_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_products_price ON products (base_price);
-- Orders
CREATE INDEX idx_orders_user_created ON orders (user_id, created_at DESC);
CREATE INDEX idx_orders_status ON orders (status);
-- Stock integrity
ALTER TABLE product_variants ADD CONSTRAINT chk_stock CHECK (stock_quantity >= 0 AND reserved_quantity >= 0);
-- Chatbot retrieval
CREATE INDEX idx_chunks_embedding ON knowledge_chunks USING hnsw (embedding vector_cosine_ops);
CREATE INDEX idx_chat_msgs_conv ON chat_messages (conversation_id, created_at);
```

## 5. Data Integrity Rules
- Order creation, stock reservation, and coupon redemption run in **one transaction**; stock updated with `SELECT … FOR UPDATE` (or atomic `UPDATE … WHERE stock >= qty`).
- Webhook processing is idempotent via `webhook_events` unique key.
- `orders.grand_total = subtotal − discount_total + shipping_total + tax_total` (validated in domain layer and DB check).
- Reviews only by users with a delivered order containing the product.
- Chat tool queries always scope by `user_id` from the authenticated session.

## 6. SQLAlchemy Model Sketch

```python
class ProductModel(Base):
    __tablename__ = "products"
    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    name: Mapped[str]
    slug: Mapped[str] = mapped_column(unique=True)
    base_price: Mapped[int]            # minor units
    status: Mapped[ProductStatus]
    variants: Mapped[list["VariantModel"]] = relationship(back_populates="product")

# Repository interface lives in the domain; implementation in infrastructure
class ProductRepository(Protocol):
    async def get_by_slug(self, slug: str) -> Product | None: ...
    async def search(self, query: ProductQuery) -> Page[Product]: ...

class SqlAlchemyProductRepository:     # implements ProductRepository
    def __init__(self, session: AsyncSession): self._session = session
```

## 7. Migration & Seed Plan
1. Alembic baseline migration: extensions + identity + catalog.
2. Incremental migrations per module (cart, orders, payments, chatbot).
3. Seed script: admin user, sample categories/brands/products, coupons, FAQ documents (embedded).
4. Never edit applied migrations; add new ones.

## 8. Retention & Privacy
- Chat messages retained 90 days by default (configurable); users can delete their conversations.
- Account deletion anonymizes user data while preserving order records for accounting.
- Webhook payloads pruned after 180 days.
