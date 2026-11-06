import { Link } from "react-router-dom";
import { ArrowRight, ShoppingBag, Trash2 } from "lucide-react";
import { useShop } from "../../context/ShopContext";
import { formatPrice } from "../../lib/format";
import { Drawer } from "../ui/Drawer";
import { QuantityStepper } from "../ui/QuantityStepper";
import { products } from "../../data/products";

export function CartDrawer() {
  const {
    cartOpen,
    setCartOpen,
    cartLines,
    cartCount,
    subtotal,
    discount,
    appliedCoupon,
    updateQuantity,
    removeFromCart,
  } = useShop();

  const freeShippingTarget = 5000;
  const remaining = Math.max(0, freeShippingTarget - subtotal);
  const progress = Math.min(100, (subtotal / freeShippingTarget) * 100);
  const total = subtotal - discount;
  const suggestion = products.find(
    (product) => !cartLines.some((line) => line.productId === product.id),
  );

  return (
    <Drawer
      open={cartOpen}
      onClose={() => setCartOpen(false)}
      title="Your bag"
      eyebrow={cartCount ? `${cartCount} ${cartCount === 1 ? "item" : "items"}` : "A little empty in here"}
      className="cart-drawer"
      footer={
        cartLines.length ? (
          <div className="cart-drawer__footer-inner">
            <div className="cart-drawer__summary">
              <span>Subtotal</span>
              <strong>{formatPrice(total)}</strong>
            </div>
            {appliedCoupon && (
              <div className="cart-drawer__coupon">
                <span>{appliedCoupon.code}</span>
                <span>−{formatPrice(discount)}</span>
              </div>
            )}
            <p>Delivery and taxes calculated at checkout.</p>
            <Link
              to="/checkout"
              className="btn btn--primary btn--full"
              onClick={() => setCartOpen(false)}
            >
              Checkout <ArrowRight size={17} />
            </Link>
            <Link
              to="/cart"
              className="btn btn--ghost btn--full"
              onClick={() => setCartOpen(false)}
            >
              View bag
            </Link>
          </div>
        ) : undefined
      }
    >
      {cartLines.length > 0 ? (
        <>
          <div className="shipping-meter">
            <div className="shipping-meter__copy">
              <span>
                {remaining > 0 ? (
                  <>
                    You’re <strong>{formatPrice(remaining)}</strong> away from free delivery
                  </>
                ) : (
                  <>You’ve unlocked free standard delivery</>
                )}
              </span>
              <span>{Math.round(progress)}%</span>
            </div>
            <div className="shipping-meter__bar">
              <span style={{ width: `${progress}%` }} />
            </div>
          </div>

          <ul className="cart-lines">
            {cartLines.map((line) => (
              <li key={`${line.productId}-${line.variantId}`} className="cart-line">
                <Link
                  to={`/product/${line.product.slug}`}
                  className="cart-line__media"
                  onClick={() => setCartOpen(false)}
                >
                  <img src={line.product.images[0]} alt={line.product.name} />
                </Link>
                <div className="cart-line__body">
                  <div className="cart-line__top">
                    <div>
                      <span className="cart-line__brand">{line.product.brand}</span>
                      <h3>
                        <Link
                          to={`/product/${line.product.slug}`}
                          onClick={() => setCartOpen(false)}
                        >
                          {line.product.name}
                        </Link>
                      </h3>
                      <p>{line.variant.label}</p>
                    </div>
                    <button
                      type="button"
                      className="icon-btn icon-btn--small"
                      onClick={() => removeFromCart(line.productId, line.variantId)}
                      aria-label={`Remove ${line.product.name}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                  <div className="cart-line__bottom">
                    <QuantityStepper
                      value={line.quantity}
                      onChange={(value) =>
                        updateQuantity(line.productId, line.variantId, value)
                      }
                      max={line.variant.stock}
                      size="sm"
                      label={`Quantity for ${line.product.name}`}
                    />
                    <strong>{formatPrice(line.lineTotal)}</strong>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          {suggestion && (
            <Link
              to={`/product/${suggestion.slug}`}
              className="cart-drawer__suggestion"
              onClick={() => setCartOpen(false)}
            >
              <img src={suggestion.images[0]} alt="" />
              <span>
                <small>You might also like</small>
                <strong>{suggestion.name}</strong>
                <em>{formatPrice(suggestion.price)}</em>
              </span>
              <ArrowRight size={16} />
            </Link>
          )}
        </>
      ) : (
        <div className="cart-empty">
          <span className="cart-empty__icon">
            <ShoppingBag size={28} />
          </span>
          <h3>Your bag is waiting.</h3>
          <p>Good things ahead. Start with the pieces everyone’s talking about.</p>
          <Link
            to="/shop"
            className="btn btn--primary"
            onClick={() => setCartOpen(false)}
          >
            Explore the shop <ArrowRight size={16} />
          </Link>
          <div className="cart-empty__links">
            <Link to="/shop?sort=new" onClick={() => setCartOpen(false)}>
              New arrivals
            </Link>
            <Link to="/shop?deals=1" onClick={() => setCartOpen(false)}>
              This week’s offers
            </Link>
          </div>
        </div>
      )}
    </Drawer>
  );
}
