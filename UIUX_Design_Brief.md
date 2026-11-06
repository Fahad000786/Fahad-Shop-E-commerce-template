# Fahad Shop — UI/UX Design Brief

**Companion to:** PRD.md, AppFlow.md

---

## 1. Brand & Design Goals

- **Brand name:** Fahad Shop
- **Personality:** modern, trustworthy, friendly, fast.
- **Goals:** reduce friction to purchase, build trust at checkout, make products the hero, keep the interface clean and fully responsive (mobile-first).
- **Reference feel:** clean marketplace layout with generous whitespace, strong product imagery, clear CTAs.

---

## 2. Design System

### 2.1 Colors (tokens)
| Token | Light | Dark | Use |
|---|---|---|---|
| `--primary` | `#2563EB` | `#3B82F6` | Primary buttons, links |
| `--primary-contrast` | `#FFFFFF` | `#0B1220` | Text on primary |
| `--accent` | `#F59E0B` | `#FBBF24` | Sale badges, highlights |
| `--success` | `#16A34A` | `#22C55E` | Paid, in stock |
| `--warning` | `#D97706` | `#F59E0B` | Low stock |
| `--danger` | `#DC2626` | `#EF4444` | Errors, remove |
| `--bg` | `#FFFFFF` | `#0B1220` | Page background |
| `--surface` | `#F8FAFC` | `#111827` | Cards, panels |
| `--border` | `#E2E8F0` | `#1F2937` | Dividers |
| `--text` | `#0F172A` | `#E5E7EB` | Body text |
| `--text-muted` | `#64748B` | `#9CA3AF` | Secondary text |

All color pairs must meet WCAG AA contrast (4.5:1 for body text).

### 2.2 Typography
- Font: **Inter** (fallback: system-ui, sans-serif); Urdu support: **Noto Nastaliq Urdu** (later phase).
- Scale: 12 / 14 / 16 / 18 / 20 / 24 / 30 / 36 / 48 px.
- Weights: 400 body, 500 labels, 600–700 headings.
- Line height: 1.5 body, 1.2 headings.

### 2.3 Spacing, Radius, Elevation
- 4 px base grid (4, 8, 12, 16, 24, 32, 48, 64).
- Radius: 8 px (inputs/buttons), 12 px (cards), 9999 px (pills/badges).
- Shadows: `sm` (cards), `md` (dropdowns), `lg` (modals, chat widget).

### 2.4 Breakpoints
`sm 640` · `md 768` · `lg 1024` · `xl 1280` · `2xl 1536`. Design mobile-first.

### 2.5 Iconography & Motion
- Icon set: Lucide (consistent 1.5 px stroke).
- Motion: 150–250 ms ease-out for hover/press; 300 ms for drawers/modals; respect `prefers-reduced-motion`.

---

## 3. Component Library

Built as small, single-purpose components (aligned with SOLID: composition over configuration-heavy mega-components).

| Category | Components |
|---|---|
| Primitives | Button (primary/secondary/ghost/danger, sizes, loading), IconButton, Input, Textarea, Select, Checkbox, Radio, Switch, Badge, Tag, Avatar, Tooltip, Spinner, Skeleton |
| Feedback | Toast, Alert, Modal, Drawer, Confirm dialog, Empty state, Error state |
| Navigation | Navbar, Mega menu, Breadcrumbs, Tabs, Pagination, Stepper, Footer |
| Commerce | ProductCard, PriceTag (sale/original), RatingStars, VariantSelector, QuantityStepper, StockBadge, CartItem, OrderSummary, CouponInput, AddressCard, PaymentMethodCard, OrderTimeline |
| Data (admin) | DataTable (sort/filter/bulk), StatCard, Chart wrappers, FormSection, ImageUploader |
| Chatbot | ChatLauncher, ChatWindow, MessageBubble (user/bot), TypingIndicator, ProductCardCompact, QuickReplyChips, ConfirmActionCard, FeedbackButtons |

Every component defines states: default, hover, focus (visible ring), active, disabled, loading, error.

---

## 4. Key Screens & Layouts

### 4.1 Home
- Top bar: promo/shipping message.
- Header: logo, search (with autosuggest), account, wishlist, cart (count badge).
- Hero banner carousel (admin-managed).
- Category tiles → Featured products → Deals/countdown → New arrivals → Brands → Trust badges (secure payment, easy returns, fast delivery) → Newsletter → Footer.

### 4.2 Product Listing
- Left filter sidebar (desktop) / bottom-sheet filters (mobile): category, price range slider, brand, rating, availability.
- Sort dropdown, active-filter chips, grid 4/3/2 columns by breakpoint, pagination or "Load more".
- Skeleton loaders while fetching; clear empty state with "reset filters".

### 4.3 Product Detail
- Image gallery with zoom and thumbnails (swipe on mobile).
- Title, rating, price (with discount), variant selectors, stock status, quantity, **Add to cart** (sticky on mobile), wishlist.
- Tabs: Description · Specifications · Reviews · Shipping & Returns.
- Related products; recently viewed.

### 4.4 Cart
- Line items with thumbnail, variant, qty stepper, price; remove / move to wishlist.
- Order summary card (subtotal, discount, shipping estimate, tax, total); coupon field; Checkout CTA.
- Empty cart state with suggestions.

### 4.5 Checkout
- Single-page stepper: Address → Shipping → Payment → Review.
- Persistent order summary (right column desktop, collapsible on mobile).
- Payment step: selectable method cards (Card, JazzCash, Easypaisa, Bank transfer, COD) with inline forms; trust cues (lock icon, "secured by Stripe").
- Inline validation, autofill support, progress saved on refresh.

### 4.6 Order Confirmation & Account
- Confirmation: success state, order number, summary, delivery estimate, "Track order".
- Account area with side navigation: Profile, Addresses, Orders, Wishlist, Chat history, Security.
- Order detail: timeline (OrderTimeline), items, payment info, invoice download, return button.

### 4.7 Auth
- Centered card, tabs for Login/Register, Google button, password strength meter, clear error messages.

### 4.8 Admin Panel
- Left sidebar + top bar; dashboard with stat cards, revenue chart, recent orders, low-stock list.
- Data tables with search, filters, bulk actions, row actions; product form with tabs (General, Pricing, Inventory, Images, Variants, SEO).
- Dark mode supported.

---

## 5. Chatbot Assistant UI

- **Launcher:** floating circular button bottom-right (bottom-left in RTL), label "Ask Fahad Assistant", unread dot.
- **Window:** 380×600 px panel on desktop; full-screen sheet on mobile. Header (title, online status, minimize, clear chat), scrollable message list, input with send button, "Powered by AI" note.
- **Messages:** user bubbles right (primary color), bot bubbles left (surface color); streaming text with typing indicator; markdown rendering (lists, bold, links).
- **Rich replies:** compact product cards (image, name, price, "View" / "Add to cart"), order status timeline card, comparison table.
- **Quick replies:** chips such as *Find a product · Track my order · Shipping & returns · Talk to support*.
- **Confirmations:** any action (add to cart, apply coupon) shows a confirm card with explicit **Confirm / Cancel**.
- **Feedback:** 👍/👎 on each bot message.
- **Fallbacks:** if the assistant is offline, show FAQ links and support contact; "Talk to a human" always reachable.
- **Accessibility:** focus trap when open, `aria-live="polite"` for new messages, Esc to close, keyboard-friendly.
- **Privacy note:** short disclosure that chats may be stored; one-click clear history.

---

## 6. UX Principles

1. **Clarity first:** one primary action per screen section.
2. **Speed:** skeletons, optimistic UI for cart/wishlist, prefetch on hover.
3. **Trust:** show total costs early, secure-payment cues, clear return policy.
4. **Forgiveness:** easy undo/remove, form state preserved on errors, confirm destructive actions.
5. **Consistency:** reuse design tokens and components everywhere.
6. **Inclusivity:** keyboard navigable, screen-reader labels, sufficient contrast, no color-only meaning.

---

## 7. Accessibility Checklist (WCAG 2.1 AA)
- [ ] Semantic HTML landmarks and heading order
- [ ] Visible focus indicators on all interactive elements
- [ ] Alt text on product images; decorative images hidden from AT
- [ ] Form labels, error text linked via `aria-describedby`
- [ ] Touch targets ≥ 44×44 px
- [ ] Contrast ≥ 4.5:1 (text), 3:1 (UI components)
- [ ] Reduced-motion support
- [ ] Chat widget fully operable by keyboard and screen reader

---

## 8. Responsive Behavior Summary

| Element | Mobile | Tablet | Desktop |
|---|---|---|---|
| Navigation | Hamburger + bottom bar (Home, Categories, Cart, Account) | Collapsed menu | Full header + mega menu |
| Product grid | 2 columns | 3 columns | 4 columns |
| Filters | Bottom sheet | Drawer | Sidebar |
| Checkout summary | Collapsible top | Right column | Right column (sticky) |
| Chat | Full-screen sheet | Floating panel | Floating panel |

---

## 9. Content & Microcopy Guidelines
- Tone: friendly, concise, plain language; avoid jargon.
- Buttons use verbs: "Add to cart", "Place order", "Track order".
- Errors explain what happened and how to fix it.
- Currency formatted per locale (default PKR, e.g. `Rs. 4,999`).

## 10. Deliverables Expected from Design Phase
1. Figma file with tokens, components, and all screens (mobile + desktop, light + dark)
2. Interactive prototype for checkout and chatbot flows
3. Icon/illustration set and empty-state artwork
4. Handoff specs (spacing, states, responsive rules)
