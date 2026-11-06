import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  HelpCircle,
  Mail,
  MapPin,
  Package,
  Phone,
  Search,
  Truck,
} from "lucide-react";
import { useShop } from "../context/ShopContext";
import { formatDate, formatPrice } from "../lib/format";

export function TrackingPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { orders, updateOrderStatus, pushToast } = useShop();
  const query = searchParams.get("order") ?? "";
  const [orderNumber, setOrderNumber] = useState(query);
  const [email, setEmail] = useState("");
  const [formError, setFormError] = useState("");
  const order = orders.find((item) => item.number.toLowerCase() === query.toLowerCase() || item.id === query);

  const statusStep =
    order?.status === "Delivered" ? 4 : order?.status === "Shipped" ? 3 : order?.status === "Packed" ? 2 : 1;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const match = orders.find((item) => item.number.toLowerCase() === orderNumber.trim().toLowerCase());
    if (!match) {
      setFormError("We couldn’t find that order number. Check it and try again.");
      return;
    }
    if (email.trim() && match.email.toLowerCase() !== email.trim().toLowerCase()) {
      setFormError("That email doesn’t match the one on this order.");
      return;
    }
    setFormError("");
    navigate(`/track?order=${match.number}`);
  };

  const copyTracking = async () => {
    if (!order?.trackingNumber) return;
    await navigator.clipboard.writeText(order.trackingNumber);
    pushToast({ title: "Tracking number copied", tone: "success" });
  };

  return (
    <main className="tracking-page">
      <div className="shell">
        <nav className="breadcrumbs">
          <Link to="/">Home</Link><span>/</span><span>Track order</span>
        </nav>

        {!order ? (
          <div className="tracking-search">
            <div className="tracking-search__copy">
              <span className="eyebrow">Right where you left it</span>
              <h1>Track your <em>order.</em></h1>
              <p>Enter your order number and we’ll show you exactly where things are.</p>
              <div className="tracking-search__tip">
                <HelpCircle size={16} />
                <span>Your order number starts with <strong>FS-</strong> and is in your confirmation email.</span>
              </div>
            </div>
            <form className="tracking-form" onSubmit={submit}>
              <label className="field field--full">
                <span>Order number</span>
                <input
                  value={orderNumber}
                  onChange={(event) => { setOrderNumber(event.target.value); setFormError(""); }}
                  placeholder="FS-2026-01082"
                  required
                />
              </label>
              <label className="field field--full">
                <span>Email address <em>Optional for demo</em></span>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => { setEmail(event.target.value); setFormError(""); }}
                  placeholder="The email used at checkout"
                />
              </label>
              {formError && <p className="form-error">{formError}</p>}
              <button type="submit" className="btn btn--primary btn--full"><Search size={16} /> Find my order</button>
              {query && <p className="form-error">No order found for “{query}”.</p>}
              <p className="tracking-form__demo">For the demo, try <button type="button" onClick={() => setOrderNumber("FS-2026-01082")}>FS-2026-01082</button>.</p>
            </form>
          </div>
        ) : (
          <>
            <div className="tracking-head">
              <div>
                <span className="eyebrow">Order {order.number}</span>
                <h1>{order.status === "Delivered" ? "Delivered with care." : order.status === "Cancelled" ? "This order was cancelled." : "On its way to you."}</h1>
                <p>
                  {order.status === "Delivered"
                    ? `Delivered on ${formatDate(order.estimatedDelivery)}.`
                    : `Estimated delivery ${formatDate(order.estimatedDelivery)}${order.courier ? ` via ${order.courier}` : ""}.`}
                </p>
              </div>
              <span className={`tracking-status ${order.status === "Delivered" ? "is-delivered" : ""}`}>
                {order.status === "Delivered" ? <CheckCircle2 size={17} /> : <Truck size={17} />}
                {order.status}
              </span>
            </div>

            <div className="tracking-progress-card">
              <div className="tracking-progress-card__line">
                <span style={{ width: order.status === "Cancelled" ? "100%" : `${((statusStep - 1) / 3) * 100}%` }} />
              </div>
              {[
                { label: "Order placed", copy: formatDate(order.createdAt), icon: Check },
                { label: "Packed", copy: "Checked and wrapped", icon: Package },
                { label: "On its way", copy: order.courier ?? "Courier assigned", icon: Truck },
                { label: "Delivered", copy: formatDate(order.estimatedDelivery), icon: MapPin },
              ].map((step, index) => {
                const Icon = step.icon;
                const done = order.status === "Cancelled" ? index === 0 : index < statusStep;
                return (
                  <div key={step.label} className={done ? "is-done" : ""}>
                    <span>{done ? <Check size={14} /> : <Icon size={15} />}</span>
                    <strong>{step.label}</strong>
                    <small>{step.copy}</small>
                  </div>
                );
              })}
            </div>

            <div className="tracking-layout">
              <div className="tracking-main">
                <section className="tracking-card">
                  <div className="tracking-card__head"><h2>Shipment details</h2><span>{order.items.reduce((sum, item) => sum + item.quantity, 0)} items</span></div>
                  <div className="tracking-info-grid">
                    <div><span><Truck size={15} /> Courier</span><strong>{order.courier ?? "Awaiting courier"}</strong></div>
                    <div>
                      <span>Tracking number</span>
                      <strong>{order.trackingNumber ?? "Available when shipped"}</strong>
                      {order.trackingNumber && <button type="button" onClick={copyTracking}><Copy size={13} /> Copy</button>}
                    </div>
                    <div><span><MapPin size={15} /> Shipping to</span><strong>{order.address.city}, {order.address.province}</strong></div>
                    <div><span>Delivery</span><strong>{formatDate(order.estimatedDelivery)}</strong></div>
                  </div>
                  <div className="tracking-address">
                    <strong>{order.address.fullName}</strong>
                    <p>{order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ""}<br />{order.address.city}, {order.address.province} {order.address.postalCode}<br />{order.address.phone}</p>
                  </div>
                </section>

                <section className="tracking-card">
                  <div className="tracking-card__head"><h2>In this order</h2></div>
                  <div className="tracking-items">
                    {order.items.map((item) => (
                      <div key={`${item.productId}-${item.variantId}`} className="tracking-item">
                        <img src={item.image} alt={item.productName} />
                        <div><strong>{item.productName}</strong><span>{item.variantName} · Qty {item.quantity}</span></div>
                        <strong>{formatPrice(item.unitPrice * item.quantity)}</strong>
                      </div>
                    ))}
                  </div>
                  <div className="summary-total">
                    <span>Order total <small>PKR</small></span>
                    <strong>{formatPrice(order.total)}</strong>
                  </div>
                </section>

                <div className="tracking-actions">
                  {order.status === "Processing" && (
                    <button
                      type="button"
                      className="btn btn--outline"
                      onClick={() => {
                        updateOrderStatus(order.id, "Cancelled");
                        pushToast({ title: "Order cancelled", description: "A confirmation is on its way.", tone: "info" });
                      }}
                    >
                      Cancel this order
                    </button>
                  )}
                  {order.status === "Delivered" && (
                    <button type="button" className="btn btn--outline" onClick={() => pushToast({ title: "Return request started", description: "Our care team will email you within one working day.", tone: "success" })}>
                      Start a return
                    </button>
                  )}
                  <Link to="/contact" className="btn btn--ghost">Need help with this order? <ArrowRight size={15} /></Link>
                </div>
              </div>

              <aside className="tracking-aside">
                <div className="tracking-help-card">
                  <span className="eyebrow">Here for you</span>
                  <h3>A question about your delivery?</h3>
                  <p>Our care team can help with changes, delays or anything else.</p>
                  <a href="mailto:hello@fahadshop.pk"><Mail size={15} /> hello@fahadshop.pk</a>
                  <a href="tel:+923001234567"><Phone size={15} /> +92 300 123 4567</a>
                </div>
                <div className="tracking-summary-card">
                  <h3>Order summary</h3>
                  <div><span>Order</span><strong>{order.number}</strong></div>
                  <div><span>Placed</span><span>{formatDate(order.createdAt)}</span></div>
                  <div><span>Payment</span><span>{order.paymentLabel}</span></div>
                  <div><span>Status</span><span>{order.status}</span></div>
                  <Link to="/account">Go to my account <ArrowRight size={14} /></Link>
                </div>
              </aside>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
