import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowRight,
  Check,
  ChevronDown,
  Heart,
  Lock,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
} from "lucide-react";
import { categoryName, getProductBySlug, products } from "../data/products";
import { useShop } from "../context/ShopContext";
import { classNames, discountPercent, formatPrice, getInitials, orderEstimate } from "../lib/format";
import { RatingStars } from "../components/ui/RatingStars";
import { ProductCard } from "../components/ui/ProductCard";
import { QuantityStepper } from "../components/ui/QuantityStepper";

const reviewPool = [
  {
    name: "Mahnoor K.",
    city: "Lahore",
    date: "12 Oct 2026",
    rating: 5,
    title: "Better than I expected",
    body: "Beautifully made and packaged with real care. It arrived faster than the estimate and feels like something I’ll keep for years.",
    verified: true,
  },
  {
    name: "Hamza S.",
    city: "Karachi",
    date: "04 Oct 2026",
    rating: 5,
    title: "Exactly what I was looking for",
    body: "Great quality for the price, and the details are just as good in person. The follow-up from the team was a nice touch.",
    verified: true,
  },
  {
    name: "Ayesha N.",
    city: "Islamabad",
    date: "27 Sep 2026",
    rating: 4,
    title: "Very happy with it",
    body: "Lovely piece and a smooth delivery. I would have liked one more colour option, but the one I chose is perfect.",
    verified: true,
  },
];

export function ProductPage() {
  const { slug = "" } = useParams();
  const product = getProductBySlug(slug);
  const {
    addToCart,
    toggleWishlist,
    isWishlisted,
    recentlyViewed,
    markViewed,
    pushToast,
    setSearchOpen,
  } = useShop();

  const [activeVariantId, setActiveVariantId] = useState(product?.variants[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [selectedRating, setSelectedRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  useEffect(() => {
    if (!product) return;
    setActiveVariantId(product.variants[0]?.id ?? "");
    setQuantity(1);
    setActiveImage(0);
    setSelectedRating(0);
    setReviewText("");
    setReviewSubmitted(false);
    markViewed(product.id);
  }, [product?.id, markViewed]);

  const recentProducts = useMemo(() => {
    if (!product) return [];
    return recentlyViewed
      .filter((id) => id !== product.id)
      .map((id) => products.find((item) => item.id === id))
      .filter((item): item is NonNullable<typeof item> => Boolean(item))
      .slice(0, 4);
  }, [product, recentlyViewed]);

  if (!product) {
    return (
      <main className="shell page-section">
        <div className="empty-state">
          <h1>We can’t find that piece.</h1>
          <p>It may have sold out or moved. There’s plenty more to discover.</p>
          <Link to="/shop" className="btn btn--primary">Back to the shop</Link>
        </div>
      </main>
    );
  }

  const variant = product.variants.find((item) => item.id === activeVariantId) ?? product.variants[0];
  const wished = isWishlisted(product.id);
  const discount = discountPercent(product.price, product.compareAt);
  const inStock = variant.stock > 0;
  const related = products
    .filter((item) => item.category === product.category && item.id !== product.id)
    .concat(products.filter((item) => item.category !== product.category && item.id !== product.id))
    .slice(0, 4);

  const shareProduct = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        pushToast({ title: "Link copied", description: "Ready to share.", tone: "success" });
      }
    } catch {
      // Sharing cancelled.
    }
  };

  return (
    <main className="product-page">
      <div className="shell">
        <nav className="breadcrumbs product-breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to={`/shop?category=${product.category}`}>{categoryName(product.category)}</Link>
          <span>/</span>
          <span>{product.name}</span>
        </nav>

        <div className="product-hero">
          <div className="product-gallery">
            <div className="product-gallery__thumbs" role="tablist" aria-label="Product images">
              {product.images.map((image, index) => (
                <button
                  key={image}
                  type="button"
                  role="tab"
                  aria-selected={activeImage === index}
                  className={activeImage === index ? "is-active" : ""}
                  onClick={() => setActiveImage(index)}
                >
                  <img src={image} alt={`${product.name} view ${index + 1}`} />
                </button>
              ))}
            </div>
            <div className="product-gallery__main">
              {discount > 0 && <span className="product-gallery__sale">-{discount}%</span>}
              <img src={product.images[activeImage]} alt={product.name} className="product-gallery__image" />
              <span className="product-gallery__hint"><Sparkles size={13} /> Hover to look closer</span>
            </div>
          </div>

          <div className="product-info">
            <div className="product-info__top">
              <Link to={`/shop?category=${product.category}`} className="product-info__brand">
                {product.brand}
              </Link>
              <div className="product-info__tools">
                <button type="button" className="icon-btn icon-btn--outline" onClick={shareProduct} aria-label="Share this product">
                  <Share2 size={17} />
                </button>
                <button
                  type="button"
                  className={classNames("icon-btn icon-btn--outline", wished && "is-active")}
                  onClick={() => toggleWishlist(product.id)}
                  aria-label={wished ? "Remove from saved" : "Save for later"}
                  aria-pressed={wished}
                >
                  <Heart size={17} fill={wished ? "currentColor" : "none"} />
                </button>
              </div>
            </div>

            <h1>{product.name}</h1>
            <div className="product-info__rating">
              <RatingStars rating={product.rating} count={product.reviewCount} size={15} />
              <a href="#reviews">Read reviews</a>
            </div>

            <div className="product-info__price">
              <strong>{formatPrice(variant.price)}</strong>
              {product.compareAt && <del>{formatPrice(product.compareAt)}</del>}
              {product.compareAt && (
                <span>Save {formatPrice(product.compareAt - product.price)}</span>
              )}
            </div>
            <p className="product-info__tax">Inclusive of all taxes · Free delivery over Rs. 5,000</p>

            <p className="product-info__description">{product.description}</p>

            <div className="product-info__variant-block">
              <div className="product-info__variant-head">
                <span>Choose {product.category === "style" ? "size" : "option"}</span>
                <span>{variant.label}</span>
              </div>
              <div className="variant-options">
                {product.variants.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={item.stock === 0}
                    className={classNames(activeVariantId === item.id && "is-active", item.stock === 0 && "is-sold-out")}
                    onClick={() => {
                      setActiveVariantId(item.id);
                      setQuantity(1);
                    }}
                    aria-pressed={activeVariantId === item.id}
                  >
                    {item.label}
                    {item.stock === 0 && <small>Sold out</small>}
                  </button>
                ))}
              </div>
            </div>

            <div className="product-info__buy">
              <QuantityStepper
                value={quantity}
                onChange={setQuantity}
                max={Math.max(1, variant.stock)}
                label="Quantity"
              />
              <button
                type="button"
                className="btn btn--primary btn--lg product-info__add"
                disabled={!inStock}
                onClick={() => addToCart(product.id, variant.id, quantity)}
              >
                {inStock ? (
                  <>Add to bag · {formatPrice(variant.price * quantity)}</>
                ) : (
                  "Currently sold out"
                )}
                {inStock && <ArrowRight size={17} />}
              </button>
            </div>

            <div className={classNames("stock-note", !inStock && "stock-note--out")}>
              <span className="stock-note__dot" />
              {!inStock
                ? "Out of stock — check back soon"
                : variant.stock <= 5
                  ? `Only ${variant.stock} left — worth moving quickly`
                  : "In stock and ready to ship"}
            </div>

            <div className="product-perks">
              <div>
                <Truck size={19} />
                <span><strong>Delivery by {orderEstimate(4)}</strong><small>Free standard over Rs. 5,000</small></span>
              </div>
              <div>
                <RotateCcw size={19} />
                <span><strong>7-day easy returns</strong><small>Simple, no-questions returns</small></span>
              </div>
              <div>
                <ShieldCheck size={19} />
                <span><strong>Secure checkout</strong><small>Card, wallet or cash on delivery</small></span>
              </div>
            </div>

            <div className="product-info__ask">
              <Sparkles size={16} />
              <span>Questions about this piece?</span>
              <button type="button" onClick={() => setSearchOpen(true)}>Search similar</button>
            </div>

            <div className="product-accordions">
              <details>
                <summary>Details & materials <ChevronDown size={16} /></summary>
                <ul>
                  {product.details.map((detail) => (
                    <li key={detail}><Check size={14} /> {detail}</li>
                  ))}
                </ul>
              </details>
              <details>
                <summary>Specifications <ChevronDown size={16} /></summary>
                <dl className="spec-list">
                  {Object.entries(product.specs).map(([key, value]) => (
                    <div key={key}><dt>{key}</dt><dd>{value}</dd></div>
                  ))}
                </dl>
              </details>
              <details>
                <summary>Shipping & returns <ChevronDown size={16} /></summary>
                <p>
                  Standard delivery takes 3–5 working days and is free on orders over Rs. 5,000.
                  Express delivery is available at checkout. Returns are accepted within 7 days of
                  delivery in original condition.
                </p>
              </details>
            </div>
          </div>
        </div>
      </div>

      <section className="product-reviews section" id="reviews">
        <div className="shell">
          <div className="product-reviews__head">
            <div>
              <span className="eyebrow">Tried, tested, loved</span>
              <h2>What people are <em>saying.</em></h2>
            </div>
            <button type="button" className="btn btn--outline" onClick={() => document.getElementById("review-form")?.scrollIntoView({ behavior: "smooth" })}>
              Write a review
            </button>
          </div>
          <div className="review-layout">
            <aside className="review-summary">
              <strong>{product.rating.toFixed(1)}</strong>
              <RatingStars rating={product.rating} size={16} compact />
              <span>Based on {product.reviewCount} verified reviews</span>
              <div className="review-bars">
                {[
                  [5, 82],
                  [4, 12],
                  [3, 4],
                  [2, 1],
                  [1, 1],
                ].map(([stars, percent]) => (
                  <div key={stars}>
                    <span>{stars}</span>
                    <Star size={11} fill="currentColor" />
                    <div><i style={{ width: `${percent}%` }} /></div>
                    <small>{percent}%</small>
                  </div>
                ))}
              </div>
              <div className="review-summary__note">
                <Package size={16} />
                <span>Only customers with a delivered order can review.</span>
              </div>
            </aside>

            <div className="review-list">
              {reviewPool.map((review) => (
                <article key={review.name} className="review-item">
                  <div className="review-item__top">
                    <span className="review-item__avatar">{getInitials(review.name)}</span>
                    <div>
                      <strong>{review.name}</strong>
                      <span>{review.city} · {review.verified ? "Verified buyer" : "Customer"}</span>
                    </div>
                    <time>{review.date}</time>
                  </div>
                  <RatingStars rating={review.rating} size={13} compact />
                  <h3>{review.title}</h3>
                  <p>{review.body}</p>
                  <button type="button">Helpful ({Math.floor(review.rating * 3 + 2)})</button>
                </article>
              ))}

              <form
                id="review-form"
                className="review-form"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!selectedRating) {
                    pushToast({ title: "Choose a rating first", tone: "error" });
                    return;
                  }
                  setReviewSubmitted(true);
                  pushToast({ title: "Thanks — your review is with our team", tone: "success" });
                }}
              >
                <h3>Share your thoughts</h3>
                <p>Your review will appear once it’s been checked by our team.</p>
                {reviewSubmitted ? (
                  <div className="review-form__success">
                    <Check size={18} /> Thanks for sharing. We’ll review it shortly.
                  </div>
                ) : (
                  <>
                    <div className="review-form__stars" role="group" aria-label="Your rating">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          className={star <= selectedRating ? "is-active" : ""}
                          onClick={() => setSelectedRating(star)}
                          aria-label={`${star} star${star > 1 ? "s" : ""}`}
                        >
                          <Star size={20} fill={star <= selectedRating ? "currentColor" : "none"} />
                        </button>
                      ))}
                    </div>
                    <textarea
                      value={reviewText}
                      onChange={(event) => setReviewText(event.target.value)}
                      placeholder="What did you like about it? How does it feel in person?"
                      rows={3}
                      required
                    />
                    <button type="submit" className="btn btn--primary btn--sm">Submit review</button>
                  </>
                )}
              </form>
            </div>
          </div>
        </div>
      </section>

      <section className="related-section section">
        <div className="shell">
          <div className="section-heading">
            <div>
              <span className="eyebrow">Goes well together</span>
              <h2>You might also <em>like.</em></h2>
            </div>
            <Link to="/shop" className="text-link">Shop all <ArrowRight size={15} /></Link>
          </div>
          <div className="product-grid product-grid--4">
            {related.map((item) => <ProductCard key={item.id} product={item} />)}
          </div>
        </div>
      </section>

      {recentProducts.length > 0 && (
        <section className="recent-section section">
          <div className="shell">
            <div className="section-heading">
              <div>
                <span className="eyebrow">Where you left off</span>
                <h2>Recently <em>viewed.</em></h2>
              </div>
            </div>
            <div className="product-grid product-grid--4">
              {recentProducts.map((item) => <ProductCard key={item.id} product={item} />)}
            </div>
          </div>
        </section>
      )}

      <div className="product-sticky">
        <div>
          <small>{product.name}</small>
          <strong>{formatPrice(variant.price)}</strong>
        </div>
        <button
          type="button"
          className="btn btn--primary"
          disabled={!inStock}
          onClick={() => addToCart(product.id, variant.id, quantity)}
        >
          <Plus size={16} /> Add to bag
        </button>
      </div>
    </main>
  );
}
