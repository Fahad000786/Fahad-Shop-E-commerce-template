import { useCallback, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Bell,
  ChevronDown,
  Download,
  Eye,
  EyeOff,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  MoreHorizontal,
  Package,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Truck,
  Users,
  X,
} from "lucide-react";
import { useShop } from "../context/ShopContext";
import { categories, categoryName, products } from "../data/products";
import { formatDate, formatPrice, getInitials } from "../lib/format";
import type { Product } from "../types";
import { readStorage, writeStorage } from "../lib/storage";
import type { Order } from "../types";

type AdminTab = "overview" | "orders" | "products" | "customers";

const adminNav = [
  { id: "overview" as const, label: "Overview", icon: LayoutDashboard },
  { id: "orders" as const, label: "Orders", icon: ShoppingBag },
  { id: "products" as const, label: "Products", icon: Package },
  { id: "customers" as const, label: "Customers", icon: Users },
];

const statuses: Order["status"][] = ["Processing", "Packed", "Shipped", "Delivered", "Cancelled"];

const chartValues = [38, 51, 44, 67, 58, 76, 89];
const chartLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const ADMIN_EMAIL = "fahadvine@gmail.com";
const ADMIN_PASSWORD = "Fd786@";
const ADMIN_SESSION_KEY = "fahad.admin.v1";

interface AdminSession {
  email: string;
  signedInAt: string;
}

/* ------------------------------------------------------------------ */
/*  Admin sign in                                                     */
/* ------------------------------------------------------------------ */

function AdminLogin({ onSignedIn }: { onSignedIn: (session: AdminSession) => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setError("");

    const emailValue = email.trim();
    if (!emailValue || !password) {
      setError("Please fill in both email and password.");
      return;
    }
    if (emailValue.toLowerCase() !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
      setError("Incorrect email or password. Check the README for demo credentials.");
      return;
    }

    setSubmitting(true);
    const session: AdminSession = { email: ADMIN_EMAIL, signedInAt: new Date().toISOString() };
    writeStorage(ADMIN_SESSION_KEY, session);
    // Small pause so the “Signing in…” state is visible, then hand back to the parent.
    setTimeout(() => onSignedIn(session), 400);
  };

  return (
    <div className="admin-login">
      <aside className="admin-login__aside">
        <Link to="/" className="brand brand--light">
          <span className="brand__word">fahad</span><span className="brand__dot" /><span className="brand__suffix">shop</span>
        </Link>
        <div className="admin-login__aside-copy">
          <span className="eyebrow">Store operations</span>
          <h2>Everything in one calm, <em>considered</em> place.</h2>
          <p>Orders, products and customers for Fahad Shop — all in a single dashboard.</p>
        </div>
        <div className="admin-login__aside-foot">
          <span>Fahad Shop · Lahore, Pakistan</span>
          <span>Admin demo</span>
        </div>
      </aside>

      <main className="admin-login__main">
        <Link to="/" className="brand admin-login__mobile-brand">
          <span className="brand__word">fahad</span><span className="brand__dot" /><span className="brand__suffix">shop</span>
        </Link>
        <form className="admin-login__form" onSubmit={submit} noValidate>
          <span className="eyebrow">Admin access</span>
          <h1>Welcome back,<br /><em>Fahad.</em></h1>
          <p>Sign in to manage the store.</p>

          {error && <div className="admin-login__error" role="alert">{error}</div>}

          <label className="field field--full">
            <span>Email address</span>
            <div className="auth-input">
              <Mail size={16} />
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="fahadvine@gmail.com"
                autoComplete="username"
                className={error ? "has-error" : ""}
                required
              />
            </div>
          </label>

          <label className="field field--full">
            <span>Password</span>
            <div className="auth-input">
              <Lock size={16} />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                className={error ? "has-error" : ""}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </label>

          <button type="submit" className="btn btn--primary btn--lg btn--full" disabled={submitting}>
            {submitting ? "Signing in…" : <>Sign in <ArrowRight size={15} /></>}
          </button>

          <p className="admin-login__note"><ShieldCheck size={13} /> Demo credentials are listed in the project README.</p>
          <Link to="/" className="admin-login__back"><ArrowLeft size={14} /> Back to storefront</Link>
        </form>
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Add / edit product modal                                          */
/* ------------------------------------------------------------------ */

type ProductFormMode = "add" | "edit";

interface ProductFormProps {
  mode: ProductFormMode;
  product?: Product;
  onSave: (product: Product) => void;
  onClose: () => void;
}

function ProductForm({ mode, product, onSave, onClose }: ProductFormProps) {
  const [form, setForm] = useState({
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    brand: product?.brand ?? "",
    category: product?.category ?? "tech",
    price: String(product?.price ?? 0),
    compareAt: String(product?.compareAt ?? ""),
    rating: String(product?.rating ?? 0),
    reviewCount: String(product?.reviewCount ?? 0),
    description: product?.description ?? "",
    details: product?.details.join("\n") ?? "",
    images: product?.images.join(",") ?? "",
    badge: product?.badge ?? "",
    stock: String(product?.variants[0]?.stock ?? 0),
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const reset = () => {
    if (product) {
      setForm({
        name: product.name,
        slug: product.slug,
        brand: product.brand,
        category: product.category,
        price: String(product.price),
        compareAt: String(product.compareAt ?? ""),
        rating: String(product.rating),
        reviewCount: String(product.reviewCount),
        description: product.description,
        details: product.details.join("\n"),
        images: product.images.join(","),
        badge: product.badge ?? "",
        stock: String(product.variants[0]?.stock ?? 0),
      });
    } else {
      setForm({
        name: "", slug: "", brand: "", category: "tech", price: "0", compareAt: "",
        rating: "0", reviewCount: "0", description: "", details: "", images: "", badge: "", stock: "0",
      });
    }
    setError("");
  };

  const save = (event: FormEvent) => {
    event.preventDefault();
    setError("");

    if (!form.name || !form.slug || !form.brand || !form.price) {
      setError("Please fill in name, slug, brand and price.");
      return;
    }
    if (!/^[a-z0-9-]+$/.test(form.slug)) {
      setError("Slug must be lowercase letters, numbers and hyphens only.");
      return;
    }

    const priceNum = Number(form.price);
    const compareAtNum = form.compareAt ? Number(form.compareAt) : undefined;
    const ratingNum = Number(form.rating) || 0;
    const reviewCountNum = Number(form.reviewCount) || 0;
    const stockNum = Number(form.stock) || 0;
    const imagesArr = form.images.split(",").map((s) => s.trim()).filter(Boolean);
    const detailsArr = form.details.split("\n").map((s) => s.trim()).filter(Boolean);

    const variantId = `${form.slug}-default`;
    const newProduct: Product = {
      id: form.slug,
      slug: form.slug,
      name: form.name,
      brand: form.brand,
      category: form.category as Product["category"],
      price: priceNum,
      compareAt: compareAtNum,
      rating: ratingNum,
      reviewCount: reviewCountNum,
      images: imagesArr.length ? imagesArr : ["/images/product-placeholder.webp"],
      description: form.description,
      details: detailsArr,
      specs: {},
      variants: [{ id: variantId, label: "Default", price: priceNum, stock: stockNum }],
      badge: (form.badge as Product["badge"]) || undefined,
    };

    setSubmitting(true);
    setTimeout(() => {
      onSave(newProduct);
      setSubmitting(false);
      onClose();
    }, 400);
  };

  return (
    <div className="admin-modal">
      <button type="button" className="admin-modal__backdrop" aria-label="Close" onClick={onClose} />
      <div className="admin-modal__panel">
        <button type="button" className="admin-modal__close" aria-label="Close" onClick={onClose}>
          <X size={18} />
        </button>
        <form className="admin-modal__form" onSubmit={save} noValidate>
          <div className="admin-modal__head">
            <span className="eyebrow">{mode === "add" ? "Add product" : "Edit product"}</span>
            <h2>{mode === "add" ? "New catalogue item" : `Edit ${product?.name}`}</h2>
          </div>

          {error && <div className="admin-login__error" role="alert">{error}</div>}

          <div className="admin-form-grid">
            <label className="field field--full">
              <span>Product name</span>
              <input
                type="text"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="Aurora ANC Headphones"
                required
              />
            </label>
            <label className="field field--full">
              <span>Slug (URL)</span>
              <input
                type="text"
                value={form.slug}
                onChange={(event) => setForm({ ...form, slug: event.target.value })}
                placeholder="aurora-anc-headphones"
                required
              />
            </label>
            <label className="field field--full">
              <span>Brand</span>
              <input
                type="text"
                value={form.brand}
                onChange={(event) => setForm({ ...form, brand: event.target.value })}
                placeholder="Aurora"
                required
              />
            </label>
            <label className="field field--full">
              <span>Category</span>
              <select
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value as Product["category"] })}
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </label>
            <label className="field field--full">
              <span>Price (Rs.)</span>
              <input
                type="number"
                value={form.price}
                onChange={(event) => setForm({ ...form, price: event.target.value })}
                placeholder="18999"
                required
              />
            </label>
            <label className="field field--full">
              <span>Compare at price (Rs.)</span>
              <input
                type="number"
                value={form.compareAt}
                onChange={(event) => setForm({ ...form, compareAt: event.target.value })}
                placeholder="22999"
              />
            </label>
            <label className="field field--full">
              <span>Rating</span>
              <input
                type="number"
                value={form.rating}
                onChange={(event) => setForm({ ...form, rating: event.target.value })}
                min="0" max="5" step="0.1"
              />
            </label>
            <label className="field field--full">
              <span>Review count</span>
              <input
                type="number"
                value={form.reviewCount}
                onChange={(event) => setForm({ ...form, reviewCount: event.target.value })}
              />
            </label>
            <label className="field field--full">
              <span>Stock (default variant)</span>
              <input
                type="number"
                value={form.stock}
                onChange={(event) => setForm({ ...form, stock: event.target.value })}
                placeholder="14"
                required
              />
            </label>
            <label className="field field--full">
              <span>Badge</span>
              <select value={form.badge} onChange={(event) => setForm({ ...form, badge: event.target.value })}>
                <option value="">None</option>
                <option value="Bestseller">Bestseller</option>
                <option value="New">New</option>
                <option value="Editor's pick">Editor's pick</option>
                <option value="Limited">Limited</option>
              </select>
            </label>
            <label className="field field--full">
              <span>Images (comma separated)</span>
              <input
                type="text"
                value={form.images}
                onChange={(event) => setForm({ ...form, images: event.target.value })}
                placeholder="/images/aurora-1.webp, /images/aurora-2.webp"
              />
              <small className="form-note">Use paths under /images/, separated by commas.</small>
            </label>
            <label className="field field--full">
              <span>Description</span>
              <textarea
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                rows={3}
                placeholder="Short product description…"
              />
            </label>
            <label className="field field--full">
              <span>Details (one per line)</span>
              <textarea
                value={form.details}
                onChange={(event) => setForm({ ...form, details: event.target.value })}
                rows={4}
                placeholder="Active noise cancellation\n40-hour battery\nUSB-C charging"
              />
            </label>
          </div>

          <div className="admin-modal__actions">
            <button type="button" className="btn btn--outline" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn--primary btn--lg" disabled={submitting}>
              {submitting ? "Saving…" : mode === "add" ? "Add product" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Admin page                                                        */
/* ------------------------------------------------------------------ */

export function AdminPage() {
  const navigate = useNavigate();
  const { orders, updateOrderStatus, pushToast } = useShop();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [search, setSearch] = useState("");
  const [chartRange, setChartRange] = useState("This week");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [modal, setModal] = useState<{ mode: ProductFormMode; product?: Product } | null>(null);
  const [adminSession, setAdminSession] = useState<AdminSession | null>(() =>
    readStorage<AdminSession | null>(ADMIN_SESSION_KEY, null),
  );

  // In-memory product catalogue that persists for the session.
  const [catalogue, setCatalogue] = useState<Product[]>(products);

  const revenue = orders.reduce((sum, order) => sum + order.total, 0);
  const avgOrder = orders.length ? Math.round(revenue / orders.length) : 0;
  const lowStock = catalogue.filter((product) =>
    product.variants.some((variant) => variant.stock > 0 && variant.stock <= 5),
  );

  const filteredOrders = useMemo(
    () =>
      orders.filter((order) =>
        `${order.number} ${order.address.fullName} ${order.email} ${order.status}`
          .toLowerCase()
          .includes(search.toLowerCase()),
      ),
    [orders, search],
  );

  const filteredProducts = useMemo(() =>
    catalogue.filter((product) =>
      `${product.name} ${product.brand} ${categoryName(product.category)}`
        .toLowerCase()
        .includes(search.toLowerCase()),
    ),
  [catalogue, search]);

  const customers = useMemo(() => {
    const map = new Map<string, { name: string; email: string; orders: number; spent: number; last: string }>();
    orders.forEach((order) => {
      const existing = map.get(order.email);
      if (existing) {
        existing.orders += 1;
        existing.spent += order.total;
        if (new Date(order.createdAt) > new Date(existing.last)) existing.last = order.createdAt;
      } else {
        map.set(order.email, {
          name: order.address.fullName,
          email: order.email,
          orders: 1,
          spent: order.total,
          last: order.createdAt,
        });
      }
    });
    return Array.from(map.values());
  }, [orders]);

  const topProducts = products
    .map((product) => ({
      product,
      revenue: orders.reduce(
        (sum, order) =>
          sum +
          order.items
            .filter((item) => item.productId === product.id)
            .reduce((lineSum, item) => lineSum + item.unitPrice * item.quantity, 0),
        0,
      ),
    }))
    .filter((item) => item.revenue > 0)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 4);

  const maxValue = Math.max(...chartValues);
  const chartPoints = chartValues.map((value, index) => ({
    x: (index / (chartValues.length - 1)) * 700,
    y: 210 - (value / maxValue) * 170,
  }));
  const linePath = chartPoints.map((point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.y}`).join(" ");
  const areaPath = `${linePath} L700,230 L0,230 Z`;

  const downloadReport = useCallback(() => {
    const rows = orders.map((order) => `${order.number},${order.address.fullName},${order.email},${order.status},${order.total}`).join("\n");
    const blob = new Blob([`Order Number,Customer,Email,Status,Total\n${rows}`], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "fahad-shop-orders.csv";
    anchor.click();
    URL.revokeObjectURL(url);
    pushToast({ title: "Orders report downloaded", tone: "success" });
  }, [orders, pushToast]);

  const handleSaveProduct = useCallback((product: Product) => {
    setCatalogue((prev) => {
      const exists = prev.findIndex((p) => p.id === product.id);
      const next = exists >= 0 ? prev.map((p) => (p.id === product.id ? product : p)) : [...prev, product];
      return next;
    });
    pushToast({ title: "Product saved", description: product.name, tone: "success" });
  }, [pushToast]);

  const openAddProduct = () => {
    setModal({ mode: "add" });
    setTab("products");
  };

  const openEditProduct = (product: Product) => {
    setModal({ mode: "edit", product });
    setTab("products");
  };

  const deleteProduct = useCallback((id: string) => {
    if (!window.confirm("Delete this product from the catalogue?")) return;
    setCatalogue((prev) => prev.filter((p) => p.id !== id));
    pushToast({ title: "Product removed", tone: "info" });
  }, [pushToast]);

  const signOut = () => {
    writeStorage(ADMIN_SESSION_KEY, null);
    setAdminSession(null);
    setModal(null);
    pushToast({ title: "Signed out of the admin panel", tone: "info" });
  };

  if (!adminSession) {
    return <AdminLogin onSignedIn={setAdminSession} />;
  }

  return (
    <div className="admin">
      <aside className={`admin-sidebar ${sidebarOpen ? "is-open" : ""}`}>
        <div className="admin-sidebar__brand">
          <Link to="/" className="brand brand--light">
            <span className="brand__word">fahad</span><span className="brand__dot" /><span className="brand__suffix">shop</span>
          </Link>
          <span>ADMIN</span>
        </div>
        <div className="admin-store-card">
          <span>FS</span>
          <div><strong>Fahad Shop</strong><small>Lahore · Pakistan</small></div>
          <ChevronDown size={14} />
        </div>
        <nav className="admin-nav" aria-label="Admin navigation">
          <span>Manage</span>
          {adminNav.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={tab === item.id ? "is-active" : ""}
                onClick={() => { setTab(item.id); setSearch(""); setSidebarOpen(false); setModal(null); }}
              >
                <Icon size={17} /> {item.label}
                {item.id === "orders" && <small>{orders.length}</small>}
              </button>
            );
          })}
          <span>Store</span>
          <button type="button" onClick={() => pushToast({ title: "Settings are outside this demo", tone: "info" })}><Settings size={17} /> Settings</button>
          <button type="button" onClick={() => pushToast({ title: "Analytics is outside this demo", tone: "info" })}><TrendingUp size={17} /> Analytics</button>
        </nav>
        <div className="admin-sidebar__foot">
          <div className="admin-promo">
            <Sparkles size={18} />
            <strong>Fahad Assistant</strong>
            <p>12 conversations this week. View transcripts.</p>
            <button type="button" onClick={() => pushToast({ title: "Chat transcripts are outside this demo", tone: "info" })}>View chats</button>
          </div>
          <Link to="/" className="admin-back"><ArrowLeft size={15} /> Back to storefront</Link>
          <button type="button" className="admin-signout" onClick={signOut}><LogOut size={15} /> Sign out</button>
        </div>
      </aside>

      {sidebarOpen && <button type="button" className="admin-backdrop" aria-label="Close menu" onClick={() => setSidebarOpen(false)} />}

      <div className="admin-main">
        <header className="admin-topbar">
          <div className="admin-topbar__left">
            <button type="button" className="admin-menu-btn" aria-label="Open menu" onClick={() => setSidebarOpen(true)}>
              <LayoutDashboard size={19} />
            </button>
            <div className="admin-search">
              <Search size={16} />
              <input
                aria-label="Search orders, products or customers"
                placeholder="Search orders, products, customers…"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>
          <div className="admin-topbar__right">
            <span className="admin-demo-tag"><i /> Demo mode</span>
            <button type="button" className="icon-btn" aria-label="Notifications" onClick={() => pushToast({ title: "3 low-stock items need attention", tone: "info" })}><Bell size={18} /><i className="count-dot">3</i></button>
            <button type="button" className="icon-btn" aria-label="Sign out" title="Sign out" onClick={signOut}><LogOut size={17} /></button>
            <div className="admin-user">
              <span>FA</span>
              <div><strong>Fahad Ahmed</strong><small>Store owner</small></div>
              <ChevronDown size={14} />
            </div>
          </div>
        </header>

        <main className="admin-content">
          {tab === "overview" && (
            <>
              <div className="admin-page-head">
                <div>
                  <span className="eyebrow">Thursday, 5 November</span>
                  <h1>Good morning, Fahad.</h1>
                  <p>Here’s how the shop is doing today.</p>
                </div>
                <div className="admin-head-actions">
                  <button type="button" className="btn btn--outline btn--sm" onClick={downloadReport}><Download size={14} /> Export</button>
                  <button type="button" className="btn btn--primary btn--sm" onClick={openAddProduct}><Plus size={15} /> Add product</button>
                </div>
              </div>

              <div className="admin-stats">
                <div className="admin-stat">
                  <div className="admin-stat__head"><span>Total revenue</span><span className="trend trend--up"><ArrowUpRight size={13} /> 12.4%</span></div>
                  <strong>{formatPrice(revenue)}</strong>
                  <small>vs. Rs. 21,350 last week</small>
                  <div className="admin-stat__sparkline"><i /><i /><i /><i /><i /><i /><i /><i /></div>
                </div>
                <div className="admin-stat">
                  <div className="admin-stat__head"><span>Orders</span><span className="trend trend--up"><ArrowUpRight size={13} /> 8.2%</span></div>
                  <strong>{orders.length}</strong>
                  <small>{orders.filter((order) => order.status === "Processing").length} need processing</small>
                  <div className="admin-stat__mini-bars"><i /><i /><i /><i /><i /><i /></div>
                </div>
                <div className="admin-stat">
                  <div className="admin-stat__head"><span>Average order</span><span className="trend trend--down"><ArrowDownRight size={13} /> 2.1%</span></div>
                  <strong>{formatPrice(avgOrder)}</strong>
                  <small>Across {orders.length} orders</small>
                  <div className="admin-stat__ring"><span /></div>
                </div>
                <div className="admin-stat">
                  <div className="admin-stat__head"><span>Low stock</span><span className="trend trend--warn">Needs action</span></div>
                  <strong>{lowStock.length}</strong>
                  <small>Variants below 5 units</small>
                  <div className="admin-stat__stock"><span style={{ width: "62%" }} /></div>
                </div>
              </div>

              <div className="admin-dashboard-grid">
                <section className="admin-panel admin-chart-panel">
                  <div className="admin-panel__head">
                    <div><span className="eyebrow">Sales</span><h2>Revenue overview</h2></div>
                    <select value={chartRange} onChange={(event) => setChartRange(event.target.value)} aria-label="Chart range">
                      <option>This week</option><option>Last week</option><option>This month</option>
                    </select>
                  </div>
                  <div className="admin-chart__legend"><span><i /> Revenue</span><strong>{formatPrice(revenue + 18200)} <small><ArrowUpRight size={12} /> 14.8%</small></strong></div>
                  <div className="admin-chart">
                    <div className="admin-chart__grid"><span /><span /><span /><span /></div>
                    <svg viewBox="0 0 700 240" preserveAspectRatio="none" aria-label="Revenue chart">
                      <defs>
                        <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#2f5d50" stopOpacity="0.24" />
                          <stop offset="100%" stopColor="#2f5d50" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <path d={areaPath} fill="url(#chartFill)" />
                      <path d={linePath} fill="none" stroke="#2f5d50" strokeWidth="2.5" strokeLinecap="round" />
                      {chartPoints.map((point, index) => (
                        <g key={chartLabels[index]}>
                          <circle cx={point.x} cy={point.y} r="4" fill="#f7f4ee" stroke="#2f5d50" strokeWidth="2" />
                        </g>
                      ))}
                    </svg>
                    <div className="admin-chart__labels">
                      {chartLabels.map((label) => <span key={label}>{label}</span>)}
                    </div>
                  </div>
                </section>

                <section className="admin-panel admin-top-products">
                  <div className="admin-panel__head"><div><span className="eyebrow">Top sellers</span><h2>Popular products</h2></div><button type="button" onClick={() => setTab("products")}>View all</button></div>
                  <div className="admin-top-products__list">
                    {(topProducts.length ? topProducts : catalogue.slice(0, 4).map((product) => ({ product, revenue: product.price * 3 }))).map(({ product, revenue: productRevenue }, index) => (
                      <div key={product.id} className="admin-top-product">
                        <span className="admin-rank">0{index + 1}</span>
                        <img src={product.images[0]} alt="" />
                        <div><strong>{product.name}</strong><span>{product.brand} · {product.variants.reduce((sum, variant) => sum + variant.stock, 0)} in stock</span></div>
                        <strong>{formatPrice(productRevenue)}</strong>
                      </div>
                    ))}
                  </div>
                  <button type="button" className="admin-panel__link" onClick={() => setTab("products")}>Manage inventory <ArrowUpRight size={14} /></button>
                </section>
              </div>

              <div className="admin-dashboard-grid admin-dashboard-grid--bottom">
                <section className="admin-panel admin-recent">
                  <div className="admin-panel__head"><div><span className="eyebrow">Latest</span><h2>Recent orders</h2></div><button type="button" onClick={() => setTab("orders")}>View all <ArrowUpRight size={13} /></button></div>
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Total</th><th>Status</th><th /></tr></thead>
                      <tbody>
                        {orders.slice(0, 4).map((order) => (
                          <tr key={order.id}>
                            <td><strong>{order.number}</strong></td>
                            <td><span className="admin-customer"><i>{getInitials(order.address.fullName)}</i>{order.address.fullName}</span></td>
                            <td>{formatDate(order.createdAt)}</td>
                            <td><strong>{formatPrice(order.total)}</strong></td>
                            <td><span className={`order-status order-status--${order.status.toLowerCase()}`}>{order.status}</span></td>
                            <td><button type="button" className="icon-btn icon-btn--small" aria-label={`Manage ${order.number}`} onClick={() => setTab("orders")}><MoreHorizontal size={16} /></button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                <section className="admin-panel admin-low-stock">
                  <div className="admin-panel__head"><div><span className="eyebrow">Heads up</span><h2>Low stock</h2></div><button type="button" onClick={() => setTab("products")}>Manage</button></div>
                  <div>
                    {lowStock.slice(0, 4).map((product) => {
                      const variant = product.variants.find((item) => item.stock > 0 && item.stock <= 5);
                      return (
                        <div key={product.id} className="admin-low-stock__row">
                          <img src={product.images[0]} alt="" />
                          <div><strong>{product.name}</strong><span>{variant?.label ?? "Selected option"}</span></div>
                          <span className="admin-low-stock__count">{variant?.stock} left</span>
                        </div>
                      );
                    })}
                  </div>
                  <button type="button" className="admin-panel__link" onClick={() => setTab("products")}>Review inventory <ArrowUpRight size={14} /></button>
                </section>
              </div>
            </>
          )}

          {tab === "orders" && (
            <>
              <div className="admin-page-head">
                <div><span className="eyebrow">Fulfilment</span><h1>Orders</h1><p>Manage, pack and track every order.</p></div>
                <button type="button" className="btn btn--outline btn--sm" onClick={downloadReport}><Download size={14} /> Export CSV</button>
              </div>
              <section className="admin-panel">
                <div className="admin-table-toolbar">
                  <div className="admin-table-toolbar__filters">
                    <button type="button" className="is-active">All <span>{orders.length}</span></button>
                    <button type="button">Processing</button>
                    <button type="button">Shipped</button>
                    <button type="button">Delivered</button>
                  </div>
                  <span>{filteredOrders.length} results</span>
                </div>
                <div className="admin-table-wrap">
                  <table className="admin-table admin-table--orders">
                    <thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Items</th><th>Payment</th><th>Total</th><th>Status</th></tr></thead>
                    <tbody>
                      {filteredOrders.map((order) => (
                        <tr key={order.id}>
                          <td><strong>{order.number}</strong><small>{order.items.length} items</small></td>
                          <td><span className="admin-customer"><i>{getInitials(order.address.fullName)}</i><span>{order.address.fullName}<small>{order.email}</small></span></span></td>
                          <td>{formatDate(order.createdAt)}</td>
                          <td><span className="admin-order-thumbs">{order.items.slice(0, 3).map((item) => <img key={`${item.productId}-${item.variantId}`} src={item.image} alt="" />)}</span></td>
                          <td>{order.paymentLabel}</td>
                          <td><strong>{formatPrice(order.total)}</strong></td>
                          <td>
                            <select
                              className={`admin-status-select admin-status-select--${order.status.toLowerCase()}`}
                              value={order.status}
                              onChange={(event) => updateOrderStatus(order.id, event.target.value as Order["status"])}
                              aria-label={`Status for ${order.number}`}
                            >
                              {statuses.map((status) => <option key={status}>{status}</option>)}
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!filteredOrders.length && <div className="admin-empty">No orders match “{search}”.</div>}
              </section>
            </>
          )}

          {tab === "products" && (
            <>
              <div className="admin-page-head">
                <div><span className="eyebrow">Catalogue</span><h1>Products</h1><p>{catalogue.length} active products across {categories.length} categories.</p></div>
                <button type="button" className="btn btn--primary btn--sm" onClick={openAddProduct}><Plus size={15} /> Add product</button>
              </div>
              <div className="admin-product-stats">
                <div><span>Active products</span><strong>{catalogue.length}</strong></div>
                <div><span>Total units in stock</span><strong>{catalogue.reduce((sum, product) => sum + product.variants.reduce((variantSum, variant) => variantSum + variant.stock, 0), 0)}</strong></div>
                <div><span>Low stock variants</span><strong className="is-warn">{lowStock.reduce((sum, product) => sum + product.variants.filter((variant) => variant.stock <= 5).length, 0)}</strong></div>
                <div><span>Out of stock</span><strong>{catalogue.reduce((sum, product) => sum + product.variants.filter((variant) => variant.stock === 0).length, 0)}</strong></div>
              </div>
              <section className="admin-panel">
                <div className="admin-table-wrap">
                  <table className="admin-table admin-table--products">
                    <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th /></tr></thead>
                    <tbody>
                      {filteredProducts.map((product) => {
                        const stock = product.variants.reduce((sum, variant) => sum + variant.stock, 0);
                        return (
                          <tr key={product.id}>
                            <td><span className="admin-product-cell"><img src={product.images[0]} alt="" /><span><strong>{product.name}</strong><small>{product.brand} · {product.variants.length} options</small></span></span></td>
                            <td>{categoryName(product.category)}</td>
                            <td><strong>{formatPrice(product.price)}</strong></td>
                            <td><span className={stock <= 8 ? "admin-stock-low" : ""}>{stock} units</span></td>
                            <td><span className="admin-live"><i /> Active</span></td>
                            <td>
                              <button type="button" className="icon-btn icon-btn--small" onClick={() => openEditProduct(product)}><MoreHorizontal size={16} /></button>
                              <button type="button" className="icon-btn icon-btn--small" onClick={() => deleteProduct(product.id)}><X size={16} /></button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {tab === "customers" && (
            <>
              <div className="admin-page-head">
                <div><span className="eyebrow">People</span><h1>Customers</h1><p>{customers.length} customers have ordered from the shop.</p></div>
                <button type="button" className="btn btn--outline btn--sm" onClick={downloadReport}><Download size={14} /> Export customers</button>
              </div>
              <section className="admin-panel">
                <div className="admin-table-wrap">
                  <table className="admin-table admin-table--customers">
                    <thead><tr><th>Customer</th><th>Orders</th><th>Total spent</th><th>Last order</th><th>Type</th><th /></tr></thead>
                    <tbody>
                      {customers.map((customer) => (
                        <tr key={customer.email}>
                          <td><span className="admin-customer"><i>{getInitials(customer.name)}</i><span>{customer.name}<small>{customer.email}</small></span></span></td>
                          <td>{customer.orders}</td>
                          <td><strong>{formatPrice(customer.spent)}</strong></td>
                          <td>{formatDate(customer.last)}</td>
                          <td><span className={customer.orders > 1 ? "admin-customer-type is-returning" : "admin-customer-type"}>{customer.orders > 1 ? "Returning" : "New"}</span></td>
                          <td><button type="button" className="icon-btn icon-btn--small" onClick={() => pushToast({ title: customer.name, description: `${customer.orders} orders · ${formatPrice(customer.spent)} lifetime value`, tone: "info" })}><MoreHorizontal size={16} /></button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </main>
      </div>

      {modal && (
        <ProductForm
          mode={modal.mode}
          product={modal.product}
          onSave={handleSaveProduct}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
