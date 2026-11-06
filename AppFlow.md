# Fahad Shop — App Flow

**Companion to:** PRD.md, TRD.md

---

## 1. Site Map

```
Storefront
├── Home
├── Catalog
│   ├── Category listing (filters, sort)
│   ├── Search results
│   └── Product detail
├── Cart
├── Checkout (Address → Shipping → Payment → Review)
│   └── Order confirmation
├── Auth (Login, Register, Forgot/Reset password, Verify email)
├── Account
│   ├── Profile, Addresses
│   ├── Orders → Order detail → Return request
│   ├── Wishlist
│   └── Chat history
├── Static (About, Contact, FAQ, Shipping, Returns, Privacy, Terms)
└── Chat Assistant widget (global)

Admin (/admin)
├── Dashboard
├── Products, Categories, Brands, Inventory
├── Orders, Returns & Refunds
├── Customers
├── Coupons, Banners
├── Reviews moderation
├── Chat transcripts & support tickets
└── Reports, Settings
```

---

## 2. Roles & Access

| Route group | Guest | Customer | Staff | Admin |
|---|---|---|---|---|
| Storefront browse/search/cart | ✅ | ✅ | ✅ | ✅ |
| Checkout | ✅ (guest checkout) | ✅ | ✅ | ✅ |
| Account, orders, wishlist | ❌ | ✅ | ✅ | ✅ |
| Admin: orders, returns | ❌ | ❌ | ✅ | ✅ |
| Admin: catalog, coupons, reports, settings | ❌ | ❌ | ❌ | ✅ |

---

## 3. Core User Flows

### 3.1 Registration & Login
```
Register form → validate → create user (unverified) → send verification email
  → user clicks link → account verified → auto login → redirect to previous page
Login → credentials valid? ── no → show error (rate limited)
                          └─ yes → issue tokens → merge guest cart → redirect
Forgot password → email link (expiring token) → set new password → login
```

### 3.2 Browse → Product Detail
```
Home / Category / Search → apply filters & sort → product card
  → product detail → choose variant → stock available?
       ├─ yes → Add to Cart / Add to Wishlist
       └─ no  → "Notify me" / show alternatives
```

### 3.3 Cart
```
Add item → mini-cart drawer opens → view cart page
  → change qty (validate stock) / remove / move to wishlist
  → enter coupon → valid? ── yes → discount applied
                         └─ no → error message
  → Proceed to Checkout
```

### 3.4 Checkout & Payment
```
Cart → logged in? ── no → choose "Login" or "Continue as guest" (email required)
  1. Address   (select saved / add new)
  2. Shipping  (method + fee + ETA)
  3. Payment   (Card · JazzCash · Easypaisa · Bank transfer · COD)
  4. Review    (items, totals, tax, shipping, discount)
  → Place Order → order created (pending) + stock reserved
        ├─ Card      → Stripe form (3DS if required) → webhook → paid
        ├─ Wallet    → redirect to JazzCash/Easypaisa → return URL + webhook → paid
        ├─ Bank      → show bank details → upload proof → admin approves → paid
        └─ COD       → order confirmed immediately (pay on delivery)
  → Confirmation page + email + invoice
Payment failed/abandoned → order stays pending → retry payment → auto-expire (stock released)
```

### 3.5 Order Lifecycle
```
pending → paid → processing → shipped → delivered
   │        │         │
   └────────┴─────────┴──► cancelled (before shipped)
delivered → return requested → approved → received → refunded
Every transition → notification email + order timeline update
```

### 3.6 Returns & Refunds
```
Customer: Order detail → "Request return" → select items + reason → submit
Staff/Admin: review → approve/reject → (approved) customer ships back
  → item received → refund issued via original gateway (or manual for COD)
  → customer notified
```

### 3.7 Reviews
```
Delivered order → "Write a review" → rating + text + photos
  → pending moderation → admin approves → visible on product page
```

---

## 4. Chatbot Assistant Flows

### 4.1 General interaction
```
User opens widget → greeting + quick actions
   [Find a product] [Track my order] [Shipping & returns] [Talk to support]
User types message → bot streams reply → optional action buttons / product cards
User can rate reply (👍/👎), clear conversation, or close widget
```

### 4.2 Product discovery
```
"I need running shoes under 8000" → bot calls search_products(filters)
  → shows 3–5 product cards (price/stock from live data)
  → user: "compare first two" → compare_products → comparison summary
  → "Add the blue one, size 42" → bot asks confirmation → user confirms → added to cart
```

### 4.3 Order tracking
```
"Where is my order?" → logged in? ── no → bot asks user to log in (login link)
                                  └─ yes → get_order_status (user-scoped)
  → shows status timeline + tracking link
```

### 4.4 Policy / FAQ
```
"What is your return policy?" → retrieve FAQ/policy chunks → grounded answer + link to page
No relevant content found → bot says it is unsure → offers human support
```

### 4.5 Human handoff
```
Bot cannot resolve / user asks for a human → collect email + summary
  → create support ticket → confirmation message → staff replies by email
```

### 4.6 Guardrails (flow-level)
- Mutating actions (add to cart, apply coupon) always require user confirmation.
- Unauthenticated users never receive order or personal data.
- Off-topic or abusive requests → polite redirect; repeated abuse → rate limit.

---

## 5. Admin Flows

### 5.1 Product management
```
Products → Add product → details, images, variants, pricing, stock, SEO
  → save as draft / publish → cache invalidated → visible on storefront
```

### 5.2 Order fulfilment
```
New order notification → Orders list → open order
  → verify payment (bank transfer: approve proof) → mark processing
  → add courier + tracking number → mark shipped → customer emailed
  → delivered (manual or courier webhook)
```

### 5.3 Refund
```
Order → Refund → full/partial amount + reason → gateway.refund()
  → success → order/payment status updated → customer emailed → audit log entry
```

### 5.4 Inventory
```
Stock drops below threshold → low-stock alert (dashboard + email)
Admin adjusts stock → movement logged (who, when, why)
```

---

## 6. State Diagrams

### Payment
```
initiated → requires_action → processing → succeeded
                │                 │
                └──► failed ◄─────┘
succeeded → partially_refunded → refunded
```

### Support ticket
```
open → in_progress → resolved → closed
```

---

## 7. Error & Edge-Case Handling

| Scenario | Behavior |
|---|---|
| Item goes out of stock during checkout | Block step, show which item, allow quantity update/removal |
| Price changed since added to cart | Show notice, use current price |
| Payment webhook arrives twice | Idempotent handling, no duplicate effects |
| User closes tab mid-payment | Order remains pending; "Retry payment" in account; auto-expiry |
| Token expired | Silent refresh; if it fails, redirect to login and return to page |
| Network failure | Retry UI with preserved form state |
| Coupon expired / limit reached | Clear error message, totals unchanged |
| Chatbot/LLM unavailable | Widget shows fallback with FAQ links and support contact |
| 404 / 500 | Friendly error pages with navigation back |
