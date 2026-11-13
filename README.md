# Fahad Shop — Storefront

A complete, responsive demo storefront for Fahad Shop, built with React, TypeScript, Vite and React Router. The catalogue, cart, checkout, account and admin panel run entirely in the browser with local demo data, so the site can be previewed and handed over without a backend.

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect%20with%20me-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/muhammad-fahad-8b6258370/)
[![Fiverr](https://img.shields.io/badge/Fiverr-My%20Services-1DBF73?style=for-the-badge&logo=fiverr&logoColor=white)](https://www.fiverr.com/s/p3wN1El)

---

> 📺 **Watch the demo walkthrough**

<video src="demo-video/demo-video.mp4" controls width="100%" max-width="800" muted playsinline></video>

Or [download the video](demo-video/demo-video.mp4).

## Quick start

```bash
cd frontend
npm install
npm run dev
```

Open <http://127.0.0.1:5173>.

### Production build

```bash
cd frontend
npm run build
npm run preview
```

The static build is written to `frontend/dist`. Because the app uses client-side routing, the host must rewrite unknown paths to `index.html` (SPA fallback). On Netlify, for example, add `/* /index.html 200`; on Vercel, use a rewrite to `/index.html`.

## Demo access

| Item | Value |
| --- | --- |
| Demo sign-in | `demo@fahadshop.pk` + any password of 6+ characters |
| Seeded orders | `FS-2026-01082`, `FS-2026-01041` |
| Admin panel | `/admin` — `fahadvine@gmail.com` / `Fd786@` |
| Coupons | `FAHAD10` (10% off), `WELCOME500` (Rs. 500 off), `FREESHIP` (free delivery) |

New orders created at checkout also appear in Account → Orders, order tracking and the admin panel.

### Admin access

Open `/admin` and sign in with:

- **Email:** `fahadvine@gmail.com`
- **Password:** `Fd786@`

The admin session is remembered in `localStorage` (`fahad.admin.v1`). Use **Sign out** in the sidebar or top bar to return to the sign-in screen. This is a client-side demo gate only and is not intended as production security.

## Routes

| Route | Page |
| --- | --- |
| `/` | Home |
| `/shop` | Catalogue with category, price, sort and search filters |
| `/product/:slug` | Product detail, variants, reviews, related products |
| `/cart` | Cart |
| `/checkout` | Four-step checkout (information, delivery, payment, review) |
| `/order/:id` | Order confirmation |
| `/wishlist` | Saved items |
| `/login`, `/register` | Authentication |
| `/account` | Account overview, orders, addresses, profile, saved, security |
| `/track` | Order tracking by order number |
| `/about`, `/contact`, `/faq` | Brand and support pages |
| `/shipping`, `/returns` | Delivery and returns policies |
| `/privacy`, `/terms` | Legal pages |
| `/admin` | Demo operations dashboard (orders, products, customers) |
| `*` | 404 page |

## What is included

- 19-product catalogue across five categories with variants, stock, specifications, reviews and related items.
- Cart drawer and cart page, quantity controls, coupons, delivery thresholds and order totals.
- Full checkout flow with validation, payment method mock-ups, order creation and confirmation.
- Wishlist, recently viewed items, search overlay, toasts and a rule-based "Fahad Assistant" chat widget.
- Demo admin panel with KPI cards, revenue chart, top products, low stock, and editable order statuses.
- Locally hosted imagery in `frontend/public/images` (no external image dependencies).
- Responsive layouts from mobile (390 px) to wide desktop, including a fixed mobile bottom navigation.

## Persistence

All state is stored in `localStorage`; clearing site data resets the demo.

| Key | Data |
| --- | --- |
| `fahad.cart.v1` | Cart items |
| `fahad.wishlist.v1` | Saved product IDs |
| `fahad.orders.v1` | Orders created or seeded in the demo |
| `fahad.user.v1` | Signed-in customer |
| `fahad.recent.v1` | Recently viewed products |
| `fahad.coupon.v1` | Applied coupon |

## Project structure

```
frontend/
  public/images/        Local product and editorial imagery
  src/
    components/         Layout, UI primitives and product components
    context/            ShopContext: cart, wishlist, orders, auth, coupons, toasts
    data/products.ts    Catalogue, categories and product helpers
    lib/                Formatting and storage helpers
    pages/              All route pages
    styles/             Design tokens, layout and page styles
    types.ts            Shared TypeScript types
```

Design tokens (colour, type, spacing, radius, shadow) live at the top of `frontend/src/styles/global.css`. Fonts are bundled through Fontsource (Inter and Instrument Serif), so the site has no runtime font requests.

## Scope notes

- This is a front-end demonstration: payments, authentication and admin actions are simulated locally. No card data leaves the browser and no real transactions are processed.
- Product photography is sourced from Unsplash for demonstration purposes; replace with licensed brand photography before a live launch.
- Orders and customers in the admin panel are seeded demo records, supplemented by orders created during the session.
