import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  Mail,
  MapPin,
  Package,
  Phone,
  Truck,
} from "lucide-react";
import { useShop } from "../context/ShopContext";
import { formatDate, formatPrice } from "../lib/format";

export function ConfirmationPage() {
  const { id = "" } = useParams();
  const [searchParams] = useSearchParams();
  const { getOrder, pushToast } = useShop();
  const order = getOrder(id);
  const isNew = searchParams.get("new") === "1";

  if (!order) {
    return (
      <main className="shell page-section">
        <div className="empty-state">
          <span className="empty-state__icon"><Package size={30} /></span>
          <h1>We couldn’t find that order.</h1>
          <p>Check your account for your order history, or contact us if you need a hand.</p>
          <div className="empty-state__actions">
            <Link to="/account" className="btn btn--primary">Go to my account</Link>
            <Link to="/contact" className="btn btn--outline">Contact us</Link>
          </div>
        </div>
      </main>
    );
  }

  const downloadInvoice = () => {
    const lines = order.items
      .map((item) => `${item.productName} (${item.variantName}) x${item.quantity} — ${formatPrice(item.unitPrice * item.quantity)}`)
      .join("\n");
    const invoice = `FAHAD SHOP — INVOICE\n\nOrder: ${order.number}\nDate: ${formatDate(order.createdAt)}\n\nBILL TO\n${order.address.fullName}\n${order.address.line1}\n${order.address.city}, ${order.address.province}\n${order.address.email}\n\nITEMS\n${lines}\n\nSubtotal: ${formatPrice(order.subtotal)}\nDiscount: ${formatPrice(order.discount)}\nDelivery: ${formatPrice(order.shipping)}\nTOTAL: ${formatPrice(order.total)}\n\nPayment: ${order.paymentLabel}\nStatus: ${order.status}\n\nThank you for shopping with Fahad Shop.`;
    const blob = new Blob([invoice], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${order.number}-invoice.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
    pushToast({ title: "Invoice downloaded", tone: "success" });
  };

  return (
    <main className="confirmation-page">
      <div className="shell">
        <div className="confirmation-hero">
          <div className="confirmation-hero__mark">
            <span><Check size={34} strokeWidth={2.2} /></span>
            <i className="confirmation-hero__ring confirmation-hero__ring--one" />
            <i className="confirmation-hero__ring confirmation-hero__ring--two" />
          </div>
          <span className="eyebrow">Order confirmed</span>
          <h1>{isNew ? "It’s yours." : "Here’s your order."}</h1>
          <p>
            Thank you{order.address.fullName ? `, ${order.address.fullName.split(" ")[0]}` : ""}. We’ve sent a
            confirmation to <strong>{order.email}</strong> and we’re getting everything ready.
          </p>
          <div className="confirmation-number">
            <span>Order number</span>
            <strong>{order.number}</strong>
            <span>{formatDate(order.createdAt)}</span>
          </div>
        </div>

        <div className="confirmation-progress">
          <div className="confirmation-progress__track">
            <span style={{ width: order.status === "Delivered" ? "100%" : order.status === "Shipped" ? "66%" : "22%" }} />
          </div>
          {["Order placed", "Packed with care", "On its way", "Delivered"].map((label, index) => (
            <div
              key={label}
              className={
                order.status === "Delivered"
                  ? "is-done"
                  : order.status === "Shipped" && index <= 2
                    ? "is-done"
                    : index <= 1
                      ? "is-done"
                      : ""
              }
            >
              <span>{index <= 1 || order.status === "Delivered" || (order.status === "Shipped" && index === 2) ? <Check size={12} /> : index + 1}</span>
              <small>{label}</small>
            </div>
          ))}
        </div>

        <div className="confirmation-layout">
          <div className="confirmation-main">
            <section className="confirmation-card">
              <div className="confirmation-card__head">
                <h2>Your order</h2>
                <span>{order.items.reduce((sum, item) => sum + item.quantity, 0)} items</span>
              </div>
              <div className="confirmation-items">
                {order.items.map((item) => (
                  <div key={`${item.productId}-${item.variantId}`} className="confirmation-item">
                    <img src={item.image} alt={item.productName} />
                    <div>
                      <strong>{item.productName}</strong>
                      <span>{item.variantName} · Qty {item.quantity}</span>
                    </div>
                    <strong>{formatPrice(item.unitPrice * item.quantity)}</strong>
                  </div>
                ))}
              </div>
              <div className="summary-lines">
                <div><span>Subtotal</span><strong>{formatPrice(order.subtotal)}</strong></div>
                {order.discount > 0 && <div className="summary-lines__discount"><span>Discount</span><strong>−{formatPrice(order.discount)}</strong></div>}
                <div><span>Delivery</span><strong>{order.shipping === 0 ? "Free" : formatPrice(order.shipping)}</strong></div>
              </div>
              <div className="summary-total">
                <span>Total paid <small>PKR</small></span>
                <strong>{formatPrice(order.total)}</strong>
              </div>
              <div className="confirmation-payment">
                <span>Payment</span>
                <strong>{order.paymentLabel}</strong>
              </div>
            </section>

            <section className="confirmation-card confirmation-delivery">
              <div className="confirmation-card__head"><h2>Delivery details</h2></div>
              <div className="delivery-columns">
                <div>
                  <span className="delivery-label"><MapPin size={14} /> Shipping to</span>
                  <strong>{order.address.fullName}</strong>
                  <p>
                    {order.address.line1}
                    {order.address.line2 ? <><br />{order.address.line2}</> : null}
                    <br />{order.address.city}, {order.address.province} {order.address.postalCode}
                    <br />{order.address.country}
                  </p>
                </div>
                <div>
                  <span className="delivery-label"><Truck size={14} /> Estimated delivery</span>
                  <strong>{formatDate(order.estimatedDelivery)}</strong>
                  <p>{order.courier ? `Via ${order.courier}` : "Courier assigned when packed"}{order.trackingNumber ? <><br />Tracking: {order.trackingNumber}</> : null}</p>
                  <Link to={`/track?order=${order.number}`}>Track this order <ArrowRight size={13} /></Link>
                </div>
              </div>
            </section>

            <div className="confirmation-actions">
              <Link to={`/track?order=${order.number}`} className="btn btn--primary">
                Track your order <ArrowRight size={16} />
              </Link>
              <button type="button" className="btn btn--outline" onClick={downloadInvoice}>
                <Download size={15} /> Download invoice
              </button>
            </div>
          </div>

          <aside className="confirmation-aside">
            <div className="confirmation-next">
              <span className="eyebrow">What happens next</span>
              <div>
                <span><Mail size={16} /></span>
                <p><strong>We’ll keep you posted.</strong> A confirmation email is on its way, with tracking to follow.</p>
              </div>
              <div>
                <span><Package size={16} /></span>
                <p><strong>Packed by hand.</strong> Your order is checked and wrapped with care within 1–2 working days.</p>
              </div>
              <div>
                <span><Truck size={16} /></span>
                <p><strong>Then it’s on the move.</strong> You’ll get a tracking link as soon as it leaves us.</p>
              </div>
            </div>
            <div className="confirmation-help">
              <h3>Need anything?</h3>
              <p>Our care team is here Monday–Saturday, 9am–7pm.</p>
              <a href="mailto:hello@fahadshop.pk"><Mail size={15} /> hello@fahadshop.pk</a>
              <a href="tel:+923001234567"><Phone size={15} /> +92 300 123 4567</a>
            </div>
            <div className="confirmation-continue">
              <CheckCircle2 size={18} />
              <p>Ready for a little more? Your saved items are waiting.</p>
              <Link to="/shop">Continue shopping <ArrowRight size={14} /></Link>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
