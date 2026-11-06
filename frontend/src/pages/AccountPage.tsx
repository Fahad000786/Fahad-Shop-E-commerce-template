import { useMemo, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  Check,
  ChevronRight,
  CircleUserRound,
  CreditCard,
  Heart,
  Home,
  KeyRound,
  LogOut,
  MapPin,
  MessageCircle,
  Package,
  Plus,
  ShieldCheck,
  Sparkles,
  Truck,
  X,
} from "lucide-react";
import { useShop } from "../context/ShopContext";
import { formatDate, formatPrice, getInitials } from "../lib/format";
import type { Address, Order } from "../types";
import { ProductCard } from "../components/ui/ProductCard";
import { products } from "../data/products";

type Tab = "overview" | "orders" | "addresses" | "profile" | "saved" | "chat" | "security";

const tabs: Array<{ id: Tab; label: string; icon: typeof Home }> = [
  { id: "overview", label: "Overview", icon: Home },
  { id: "orders", label: "Orders", icon: Package },
  { id: "addresses", label: "Addresses", icon: MapPin },
  { id: "profile", label: "Profile", icon: CircleUserRound },
  { id: "saved", label: "Saved items", icon: Heart },
  { id: "chat", label: "Chat history", icon: MessageCircle },
  { id: "security", label: "Security", icon: ShieldCheck },
];

const statusClass = (status: Order["status"]) => `order-status order-status--${status.toLowerCase()}`;

export function AccountPage() {
  const {
    user,
    logout,
    orders,
    wishlist,
    updateUser,
    addToCart,
    pushToast,
    setCartOpen,
  } = useShop();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("overview");
  const [orderFilter, setOrderFilter] = useState("all");
  const [profile, setProfile] = useState({
    name: user?.name ?? "",
    email: user?.email ?? "",
    phone: user?.phone ?? "",
  });
  const [addressOpen, setAddressOpen] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [password, setPassword] = useState({ current: "", next: "", confirm: "" });
  const [twoFactor, setTwoFactor] = useState(false);

  const myOrders = orders.filter(
    (order) => user && order.email.toLowerCase() === user.email.toLowerCase(),
  );
  const filteredOrders =
    orderFilter === "all"
      ? myOrders
      : myOrders.filter((order) => order.status.toLowerCase() === orderFilter);
  const savedProducts = wishlist
    .map((id) => products.find((product) => product.id === id))
    .filter((product): product is NonNullable<typeof product> => Boolean(product));
  const latestOrder = myOrders[0];
  const initialAddress = latestOrder?.address;
  const [address, setAddress] = useState<Address>({
    fullName: initialAddress?.fullName ?? user?.name ?? "",
    phone: initialAddress?.phone ?? user?.phone ?? "",
    email: initialAddress?.email ?? user?.email ?? "",
    line1: initialAddress?.line1 ?? "",
    line2: initialAddress?.line2 ?? "",
    city: initialAddress?.city ?? "",
    province: initialAddress?.province ?? "",
    postalCode: initialAddress?.postalCode ?? "",
    country: "Pakistan",
  });
  const totalSpent = useMemo(() => myOrders.reduce((sum, order) => sum + order.total, 0), [myOrders]);

  if (!user) {
    return <Navigate to="/login?redirect=/account" replace />;
  }

  const signOut = () => {
    logout();
    navigate("/");
  };

  const handleProfileSave = (event: React.FormEvent) => {
    event.preventDefault();
    updateUser({ ...user, name: profile.name, email: profile.email, phone: profile.phone });
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 2500);
  };

  const buyAgain = (order: Order) => {
    order.items.forEach((item) => addToCart(item.productId, item.variantId, item.quantity, false));
    pushToast({ title: "Added to your bag", description: `${order.items.length} items from ${order.number}`, tone: "success" });
    navigate("/cart");
  };

  const openAssistant = () => {
    const launcher = document.querySelector<HTMLButtonElement>(".chat-launcher");
    launcher?.click();
  };

  return (
    <main className="account-page">
      <div className="shell">
        <nav className="breadcrumbs">
          <Link to="/">Home</Link><span>/</span><span>My account</span>
        </nav>

        <div className="account-head">
          <div className="account-head__identity">
            <span className="account-avatar">{getInitials(user.name)}</span>
            <div>
              <span className="eyebrow">Your corner of Fahad Shop</span>
              <h1>Hello, <em>{user.name.split(" ")[0]}.</em></h1>
              <p>{user.email} {user.joined && <span>· Member since {formatDate(user.joined)}</span>}</p>
            </div>
          </div>
          <div className="account-head__actions">
            <button type="button" className="btn btn--outline btn--sm" onClick={openAssistant}><Sparkles size={15} /> Ask assistant</button>
            <button type="button" className="icon-btn icon-btn--outline" aria-label="Notifications"><Bell size={18} /></button>
          </div>
        </div>

        <div className="account-layout">
          <aside className="account-sidebar">
            <nav aria-label="Account navigation">
              {tabs.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={tab === item.id ? "is-active" : ""}
                    onClick={() => setTab(item.id)}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                    {item.id === "orders" && myOrders.length > 0 && <small>{myOrders.length}</small>}
                    {item.id === "saved" && savedProducts.length > 0 && <small>{savedProducts.length}</small>}
                  </button>
                );
              })}
              <button type="button" className="account-sidebar__signout" onClick={signOut}>
                <LogOut size={17} /><span>Sign out</span>
              </button>
            </nav>
            <div className="account-sidebar__help">
              <span><Sparkles size={15} /> A little help?</span>
              <p>Our care team is here Mon–Sat.</p>
              <Link to="/contact">Contact support <ArrowRight size={13} /></Link>
            </div>
          </aside>

          <div className="account-content">
            {tab === "overview" && (
              <div className="account-overview">
                <div className="account-stats">
                  <div><span><Package size={18} /></span><div><small>Orders placed</small><strong>{myOrders.length}</strong></div></div>
                  <div><span><Heart size={18} /></span><div><small>Saved pieces</small><strong>{savedProducts.length}</strong></div></div>
                  <div><span><CreditCard size={18} /></span><div><small>Total spent</small><strong>{formatPrice(totalSpent)}</strong></div></div>
                </div>

                <div className="account-overview__grid">
                  <div className="account-panel account-panel--order">
                    <div className="account-panel__head">
                      <div><span className="eyebrow">On its way</span><h2>Latest order</h2></div>
                      <button type="button" onClick={() => setTab("orders")}>All orders <ArrowRight size={14} /></button>
                    </div>
                    {latestOrder ? (
                      <>
                        <div className="account-latest-order">
                          <div className="account-latest-order__top">
                            <div><span className={statusClass(latestOrder.status)}>{latestOrder.status}</span><strong>{latestOrder.number}</strong><small>Placed {formatDate(latestOrder.createdAt)}</small></div>
                            <strong>{formatPrice(latestOrder.total)}</strong>
                          </div>
                          <div className="account-latest-order__images">
                            {latestOrder.items.slice(0, 4).map((item) => <img key={`${item.productId}-${item.variantId}`} src={item.image} alt={item.productName} />)}
                          </div>
                          <div className="account-latest-order__progress">
                            <div><span style={{ width: latestOrder.status === "Delivered" ? "100%" : latestOrder.status === "Shipped" ? "70%" : "35%" }} /></div>
                            <div><span>Processing</span><span>Shipped</span><span>Delivered</span></div>
                          </div>
                          <div className="account-latest-order__actions">
                            <Link to={`/track?order=${latestOrder.number}`} className="btn btn--primary btn--sm">Track order</Link>
                            <button type="button" className="btn btn--ghost btn--sm" onClick={() => buyAgain(latestOrder)}>Buy again</button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="account-panel__empty">
                        <Package size={24} />
                        <p>No orders yet. Your first good thing is out there.</p>
                        <Link to="/shop" className="btn btn--primary btn--sm">Start shopping</Link>
                      </div>
                    )}
                  </div>

                  <div className="account-panel">
                    <div className="account-panel__head">
                      <div><span className="eyebrow">Quick links</span><h2>Your details</h2></div>
                      <button type="button" onClick={() => setTab("profile")}>Edit <ArrowRight size={14} /></button>
                    </div>
                    <dl className="account-details-list">
                      <div><dt>Name</dt><dd>{user.name}</dd></div>
                      <div><dt>Email</dt><dd>{user.email}</dd></div>
                      <div><dt>Phone</dt><dd>{user.phone || "Not added yet"}</dd></div>
                      <div><dt>Default address</dt><dd>{latestOrder ? `${latestOrder.address.city}, ${latestOrder.address.province}` : "Add an address"}</dd></div>
                    </dl>
                    <button type="button" className="account-address-link" onClick={() => setTab("addresses")}><MapPin size={14} /> Manage addresses <ChevronRight size={14} /></button>
                  </div>
                </div>

                <div className="account-quick-actions">
                  <button type="button" onClick={() => setTab("orders")}><Package size={18} /><span><strong>Track an order</strong><small>See where it is</small></span><ArrowRight size={15} /></button>
                  <button type="button" onClick={() => setTab("saved")}><Heart size={18} /><span><strong>Your saved list</strong><small>{savedProducts.length} pieces waiting</small></span><ArrowRight size={15} /></button>
                  <button type="button" onClick={() => setTab("addresses")}><MapPin size={18} /><span><strong>Addresses</strong><small>Manage delivery details</small></span><ArrowRight size={15} /></button>
                  <button type="button" onClick={() => setTab("security")}><KeyRound size={18} /><span><strong>Password & security</strong><small>Keep your account safe</small></span><ArrowRight size={15} /></button>
                </div>

                {savedProducts.length > 0 && (
                  <section className="account-section">
                    <div className="account-panel__head">
                      <div><span className="eyebrow">Still thinking?</span><h2>Saved for later</h2></div>
                      <button type="button" onClick={() => setTab("saved")}>View all <ArrowRight size={14} /></button>
                    </div>
                    <div className="product-grid product-grid--3 account-saved-grid">
                      {savedProducts.slice(0, 3).map((product) => <ProductCard key={product.id} product={product} />)}
                    </div>
                  </section>
                )}
              </div>
            )}

            {tab === "orders" && (
              <section className="account-section">
                <div className="account-section__head">
                  <div><span className="eyebrow">From us, to you</span><h2>Your orders</h2><p>Everything you’ve ordered, all in one place.</p></div>
                  <Link to="/shop" className="btn btn--outline btn--sm">Continue shopping</Link>
                </div>
                <div className="order-filter">
                  {[
                    ["all", "All"],
                    ["processing", "Processing"],
                    ["packed", "Packed"],
                    ["shipped", "Shipped"],
                    ["delivered", "Delivered"],
                  ].map(([value, label]) => (
                    <button key={value} type="button" className={orderFilter === value ? "is-active" : ""} onClick={() => setOrderFilter(value)}>
                      {label}
                    </button>
                  ))}
                </div>

                {filteredOrders.length ? (
                  <div className="account-orders">
                    {filteredOrders.map((order) => (
                      <article key={order.id} className="account-order">
                        <div className="account-order__head">
                          <div><span className={statusClass(order.status)}>{order.status}</span><strong>{order.number}</strong><small>Placed {formatDate(order.createdAt)}</small></div>
                          <strong>{formatPrice(order.total)}</strong>
                        </div>
                        <div className="account-order__body">
                          <div className="account-order__images">
                            {order.items.slice(0, 3).map((item) => <img key={`${item.productId}-${item.variantId}`} src={item.image} alt={item.productName} />)}
                          </div>
                          <div className="account-order__items">
                            {order.items.map((item) => (
                              <div key={`${item.productId}-${item.variantId}`}><span>{item.productName}</span><small>{item.variantName} · Qty {item.quantity}</small></div>
                            ))}
                          </div>
                          <div className="account-order__delivery">
                            <Truck size={15} />
                            <span>{order.status === "Delivered" ? "Delivered" : "Estimated"}<strong>{formatDate(order.estimatedDelivery)}</strong></span>
                          </div>
                        </div>
                        <div className="account-order__actions">
                          <Link to={`/track?order=${order.number}`} className="btn btn--primary btn--sm">Track order</Link>
                          <button type="button" className="btn btn--outline btn--sm" onClick={() => buyAgain(order)}>Buy again</button>
                          <button type="button" className="link-button" onClick={() => pushToast({ title: "Invoice is available in your order details", tone: "info" })}>View invoice</button>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="account-panel__empty account-panel__empty--large">
                    <Package size={28} />
                    <h3>No orders here yet.</h3>
                    <p>When you place an order it will appear here, with tracking and updates.</p>
                    <Link to="/shop" className="btn btn--primary btn--sm">Find something good</Link>
                  </div>
                )}
              </section>
            )}

            {tab === "addresses" && (
              <section className="account-section">
                <div className="account-section__head">
                  <div><span className="eyebrow">Where good things go</span><h2>Your addresses</h2><p>Save delivery details for a faster checkout.</p></div>
                  <button type="button" className="btn btn--primary btn--sm" onClick={() => setAddressOpen(true)}><Plus size={15} /> Add address</button>
                </div>

                <div className="address-grid">
                  {initialAddress && (
                    <article className="address-card">
                      <span className="address-card__tag">Default</span>
                      <MapPin size={19} />
                      <h3>{initialAddress.fullName}</h3>
                      <p>{initialAddress.line1}{initialAddress.line2 ? <><br />{initialAddress.line2}</> : null}<br />{initialAddress.city}, {initialAddress.province} {initialAddress.postalCode}<br />{initialAddress.country}</p>
                      <span>{initialAddress.phone}</span>
                      <div><button type="button">Edit</button><button type="button">Remove</button></div>
                    </article>
                  )}
                  <button type="button" className="address-add" onClick={() => setAddressOpen(true)}>
                    <span><Plus size={20} /></span>
                    <strong>Add a new address</strong>
                    <p>For home, work or somewhere else.</p>
                  </button>
                </div>

                {addressOpen && (
                  <form
                    className="address-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      setAddressOpen(false);
                      pushToast({ title: "Address saved", description: `${address.city}, ${address.province}`, tone: "success" });
                    }}
                  >
                    <div className="address-form__head"><h3>Add an address</h3><button type="button" onClick={() => setAddressOpen(false)} aria-label="Close"><X size={17} /></button></div>
                    <div className="form-grid">
                      <label className="field"><span>Full name</span><input value={address.fullName} onChange={(event) => setAddress({ ...address, fullName: event.target.value })} required /></label>
                      <label className="field"><span>Phone</span><input value={address.phone} onChange={(event) => setAddress({ ...address, phone: event.target.value })} required /></label>
                      <label className="field field--full"><span>Street address</span><input value={address.line1} onChange={(event) => setAddress({ ...address, line1: event.target.value })} required /></label>
                      <label className="field"><span>City</span><input value={address.city} onChange={(event) => setAddress({ ...address, city: event.target.value })} required /></label>
                      <label className="field"><span>Province</span><input value={address.province} onChange={(event) => setAddress({ ...address, province: event.target.value })} required /></label>
                      <label className="field"><span>Postal code</span><input value={address.postalCode} onChange={(event) => setAddress({ ...address, postalCode: event.target.value })} required /></label>
                    </div>
                    <button type="submit" className="btn btn--primary btn--sm">Save address</button>
                  </form>
                )}
              </section>
            )}

            {tab === "profile" && (
              <section className="account-section account-section--narrow">
                <div className="account-section__head">
                  <div><span className="eyebrow">A little about you</span><h2>Profile details</h2><p>Keep your details up to date for smooth delivery.</p></div>
                </div>
                <form className="account-profile-form" onSubmit={handleProfileSave}>
                  <div className="profile-avatar-row">
                    <span className="account-avatar account-avatar--large">{getInitials(user.name)}</span>
                    <div><strong>Your photo</strong><p>Initials are used for your account avatar.</p></div>
                  </div>
                  <div className="form-grid">
                    <label className="field field--full"><span>Full name</span><input value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} /></label>
                    <label className="field"><span>Email address</span><input type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} /></label>
                    <label className="field"><span>Phone number</span><input type="tel" value={profile.phone} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} placeholder="+92 300 1234567" /></label>
                  </div>
                  <div className="account-form-actions">
                    <button type="submit" className="btn btn--primary">{profileSaved ? <><Check size={16} /> Saved</> : "Save changes"}</button>
                    <button type="button" className="btn btn--ghost" onClick={() => setProfile({ name: user.name, email: user.email, phone: user.phone ?? "" })}>Cancel</button>
                  </div>
                </form>
              </section>
            )}

            {tab === "saved" && (
              <section className="account-section">
                <div className="account-section__head">
                  <div><span className="eyebrow">For another day</span><h2>Saved items</h2><p>{savedProducts.length} pieces you’re thinking about.</p></div>
                  <Link to="/wishlist" className="btn btn--outline btn--sm">View full list</Link>
                </div>
                {savedProducts.length ? (
                  <div className="product-grid product-grid--3">
                    {savedProducts.map((product) => <ProductCard key={product.id} product={product} />)}
                  </div>
                ) : (
                  <div className="account-panel__empty account-panel__empty--large">
                    <Heart size={28} />
                    <h3>Nothing saved yet.</h3>
                    <p>Tap the heart on anything you like to keep it here.</p>
                    <Link to="/shop" className="btn btn--primary btn--sm">Find something good</Link>
                  </div>
                )}
              </section>
            )}

            {tab === "chat" && (
              <section className="account-section account-section--narrow">
                <div className="account-section__head">
                  <div><span className="eyebrow">Your conversations</span><h2>Chat history</h2><p>Private, and only visible to you.</p></div>
                  <button type="button" className="btn btn--outline btn--sm" onClick={openAssistant}><Sparkles size={14} /> New chat</button>
                </div>
                <div className="chat-history">
                  <article className="chat-history__item">
                    <span><Sparkles size={17} /></span>
                    <div>
                      <strong>Product recommendations</strong>
                      <p>“I’m looking for a gift under Rs. 15,000…”</p>
                      <small>2 days ago · 6 messages</small>
                    </div>
                    <button type="button" onClick={openAssistant}>Continue <ArrowRight size={14} /></button>
                  </article>
                  <article className="chat-history__item">
                    <span><Package size={17} /></span>
                    <div>
                      <strong>Order tracking</strong>
                      <p>“Where is my order FS-2026-01082?”</p>
                      <small>2 days ago · 3 messages</small>
                    </div>
                    <button type="button" onClick={openAssistant}>Continue <ArrowRight size={14} /></button>
                  </article>
                </div>
                <p className="chat-history__note"><ShieldCheck size={14} /> Chats are stored for 90 days. You can clear a conversation from the assistant panel at any time.</p>
              </section>
            )}

            {tab === "security" && (
              <section className="account-section account-section--narrow">
                <div className="account-section__head">
                  <div><span className="eyebrow">Safe and sound</span><h2>Password & security</h2><p>A few simple ways to keep your account secure.</p></div>
                </div>
                <form
                  className="security-form"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (password.next.length < 8) {
                      pushToast({ title: "Use at least 8 characters for your new password", tone: "error" });
                      return;
                    }
                    if (password.next !== password.confirm) {
                      pushToast({ title: "Those passwords don’t match", tone: "error" });
                      return;
                    }
                    setPassword({ current: "", next: "", confirm: "" });
                    pushToast({ title: "Password updated", tone: "success" });
                  }}
                >
                  <h3>Change password</h3>
                  <div className="form-grid">
                    <label className="field field--full"><span>Current password</span><input type="password" value={password.current} onChange={(event) => setPassword({ ...password, current: event.target.value })} required /></label>
                    <label className="field"><span>New password</span><input type="password" value={password.next} onChange={(event) => setPassword({ ...password, next: event.target.value })} required /></label>
                    <label className="field"><span>Confirm new password</span><input type="password" value={password.confirm} onChange={(event) => setPassword({ ...password, confirm: event.target.value })} required /></label>
                  </div>
                  <button type="submit" className="btn btn--primary btn--sm">Update password</button>
                </form>

                <div className="security-row">
                  <span><ShieldCheck size={20} /></span>
                  <div><strong>Two-factor authentication</strong><p>Add an extra layer of protection with an authenticator app.</p></div>
                  <button type="button" className={`switch ${twoFactor ? "is-on" : ""}`} onClick={() => { setTwoFactor((on) => !on); pushToast({ title: twoFactor ? "Two-factor authentication turned off" : "Two-factor authentication turned on", tone: "success" }); }} aria-label="Toggle two-factor authentication" aria-pressed={twoFactor}><span /></button>
                </div>

                <div className="security-row">
                  <span><Bell size={20} /></span>
                  <div><strong>Order & account emails</strong><p>Get updates about your orders and account activity.</p></div>
                  <span className="security-row__enabled">On</span>
                </div>

                <div className="security-sessions">
                  <h3>Signed-in devices</h3>
                  <div><span><Home size={17} /></span><div><strong>This browser</strong><p>Lahore, Pakistan · Active now</p></div><span className="security-sessions__current">This device</span></div>
                  <div><span><CircleUserRound size={17} /></span><div><strong>iPhone 15</strong><p>Karachi, Pakistan · 3 days ago</p></div><button type="button">Sign out</button></div>
                </div>
              </section>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
