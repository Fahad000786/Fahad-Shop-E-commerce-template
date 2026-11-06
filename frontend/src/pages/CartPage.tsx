import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Heart,
  Lock,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { useShop } from "../context/ShopContext";
import { formatPrice } from "../lib/format";
import { QuantityStepper } from "../components/ui/QuantityStepper";
import { ProductCard } from "../components/ui/ProductCard";
import { products } from "../data/products";

export function CartPage() {
  const {
    cartLines,
    subtotal,
    discount,
    appliedCoupon,
    updateQuantity,
    removeFromCart,
    toggleWishlist,
    isWishlisted,
    applyCoupon,
    removeCoupon,
    pushToast,
    cartCount,
  } = useShop();
  const [coupon, setCoupon] = useState("");
  const [couponMessage, setCouponMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const shipping = appliedCoupon?.type === "shipping" || subtotal >= 5000 ? 0 : 250;
  const total = subtotal - discount + shipping;
  const suggestions = products.filter((product) => !cartLines.some((line) => line.productId === product.id)).slice(0, 4);

  const handleCoupon = () => {
    if (!coupon.trim()) return;
    const result = applyCoupon(coupon);
    setCouponMessage({ ok: result.ok, text: result.message });
    if (result.ok) setCoupon("");
  };

  const handleMoveToWishlist = (productId: string, variantId: string) => {
    if (!isWishlisted(productId)) toggleWishlist(productId);
    removeFromCart(productId, variantId);
    pushToast({ title: "Moved to your saved list", tone: "success" });
  };

  if (!cartLines.length) {
    return (
      <main className="cart-page">
        <div className="shell">
          <nav className="breadcrumbs">
            <Link to="/">Home</Link><span>/</span><span>Bag</span>
          </nav>
          <div className="cart-page__empty">
            <span className="cart-page__empty-icon"><ShoppingBag size={32} /></span>
            <span className="eyebrow">Nothing in the bag, yet</span>
            <h1>A little room for<br /><em>something good.</em></h1>
            <p>Your bag is empty. Start with this week’s most-loved pieces — we have a feeling you’ll find something.</p>
            <div className="cart-page__empty-actions">
              <Link to="/shop" className="btn btn--primary btn--lg">Explore the shop <ArrowRight size={16} /></Link>
              <Link to="/shop?deals=1" className="btn btn--outline btn--lg">See this week’s offers</Link>
            </div>
          </div>
          <section className="cart-suggestions">
            <div className="section-heading">
              <div>
                <span className="eyebrow">A good place to start</span>
                <h2>Most <em>loved.</em></h2>
              </div>
              <Link to="/shop" className="text-link">Shop all <ArrowRight size={15} /></Link>
            </div>
            <div className="product-grid product-grid--4">
              {products.filter((product) => product.badge === "Bestseller").slice(0, 4).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="cart-page">
      <div className="shell">
        <nav className="breadcrumbs">
          <Link to="/">Home</Link><span>/</span><span>Bag</span>
        </nav>
        <div className="cart-page__heading">
          <div>
            <span className="eyebrow">Your selection</span>
            <h1>Your bag <span>({cartCount})</span></h1>
          </div>
          <Link to="/shop" className="text-link"><ArrowLeft size={15} /> Continue shopping</Link>
        </div>

        <div className="cart-layout">
          <section className="cart-main" aria-label="Shopping bag items">
            <div className="cart-main__note">
              <Truck size={17} />
              <span>
                {subtotal >= 5000
                  ? "You’ve unlocked free standard delivery."
                  : `Add ${formatPrice(5000 - subtotal)} more for free standard delivery.`}
              </span>
            </div>

            <ul className="cart-page-lines">
              {cartLines.map((line) => (
                <li key={`${line.productId}-${line.variantId}`} className="cart-page-line">
                  <Link to={`/product/${line.product.slug}`} className="cart-page-line__image">
                    <img src={line.product.images[0]} alt={line.product.name} />
                  </Link>
                  <div className="cart-page-line__body">
                    <div className="cart-page-line__top">
                      <div>
                        <span className="cart-page-line__brand">{line.product.brand}</span>
                        <h2><Link to={`/product/${line.product.slug}`}>{line.product.name}</Link></h2>
                        <p>Colour / option: <strong>{line.variant.label}</strong></p>
                        <span className="cart-page-line__stock">
                          <i /> In stock · ships in 1–2 days
                        </span>
                      </div>
                      <div className="cart-page-line__price">
                        <strong>{formatPrice(line.lineTotal)}</strong>
                        {line.variant.price !== line.product.price && (
                          <span>{formatPrice(line.variant.price)} each</span>
                        )}
                      </div>
                    </div>
                    <div className="cart-page-line__bottom">
                      <QuantityStepper
                        value={line.quantity}
                        onChange={(value) => updateQuantity(line.productId, line.variantId, value)}
                        max={line.variant.stock}
                        label={`Quantity for ${line.product.name}`}
                      />
                      <div>
                        <button type="button" onClick={() => handleMoveToWishlist(line.productId, line.variantId)}>
                          <Heart size={14} /> Save for later
                        </button>
                        <button type="button" onClick={() => removeFromCart(line.productId, line.variantId)}>
                          <Trash2 size={14} /> Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="cart-care">
              <BadgeCheck size={22} />
              <div>
                <strong>Every order is checked by hand.</strong>
                <p>We’ll email you the moment it’s on its way, with tracking to match.</p>
              </div>
            </div>
          </section>

          <aside className="cart-summary" aria-label="Order summary">
            <div className="cart-summary__card">
              <h2>Order summary</h2>

              <div className="coupon-block">
                {appliedCoupon ? (
                  <div className="coupon-applied">
                    <span><Tag size={15} /><strong>{appliedCoupon.code}</strong> · {appliedCoupon.label}</span>
                    <button
                      type="button"
                      onClick={() => { removeCoupon(); setCouponMessage(null); }}
                      aria-label="Remove coupon"
                    >
                      <X size={15} />
                    </button>
                  </div>
                ) : (
                  <>
                    <label htmlFor="coupon-code">Have a code?</label>
                    <div className="coupon-input">
                      <input
                        id="coupon-code"
                        value={coupon}
                        onChange={(event) => setCoupon(event.target.value)}
                        placeholder="Enter coupon code"
                        onKeyDown={(event) => event.key === "Enter" && handleCoupon()}
                      />
                      <button type="button" onClick={handleCoupon}>Apply</button>
                    </div>
                    <span className="coupon-hint">Try FAHAD10 for 10% off</span>
                  </>
                )}
                {couponMessage && (
                  <p className={couponMessage.ok ? "form-success" : "form-error"}>{couponMessage.text}</p>
                )}
              </div>

              <div className="summary-lines">
                <div><span>Subtotal</span><strong>{formatPrice(subtotal)}</strong></div>
                {discount > 0 && <div className="summary-lines__discount"><span>Discount</span><strong>−{formatPrice(discount)}</strong></div>}
                <div><span>Standard delivery</span><strong>{shipping === 0 ? "Free" : formatPrice(shipping)}</strong></div>
                <div><span>Tax</span><span className="summary-lines__muted">Included</span></div>
              </div>

              <div className="summary-total">
                <span>Total <small>PKR</small></span>
                <strong>{formatPrice(total)}</strong>
              </div>

              <Link to="/checkout" className="btn btn--primary btn--full btn--lg">
                Proceed to checkout <ArrowRight size={17} />
              </Link>

              <div className="summary-trust">
                <span><Lock size={13} /> Secure checkout</span>
                <span><Truck size={13} /> Tracked delivery</span>
                <span><BadgeCheck size={13} /> Easy returns</span>
              </div>
              <p className="summary-note">Delivery options are confirmed at checkout. Taxes included.</p>
            </div>

            <div className="summary-help">
              <span>Need a hand?</span>
              <p>Ask Fahad Assistant in the corner, or call us on <a href="tel:+923001234567">+92 300 123 4567</a>.</p>
            </div>
          </aside>
        </div>

        {suggestions.length > 0 && (
          <section className="cart-suggestions">
            <div className="section-heading">
              <div>
                <span className="eyebrow">One more thing</span>
                <h2>Pairs well with <em>your bag.</em></h2>
              </div>
            </div>
            <div className="product-grid product-grid--4">
              {suggestions.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
