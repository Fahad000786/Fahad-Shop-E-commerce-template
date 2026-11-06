import { Link } from "react-router-dom";
import { ArrowRight, Heart, ShoppingBag, Sparkles } from "lucide-react";
import { useShop } from "../context/ShopContext";
import { products } from "../data/products";
import { ProductCard } from "../components/ui/ProductCard";

export function WishlistPage() {
  const { wishlist, user } = useShop();
  const saved = wishlist
    .map((id) => products.find((product) => product.id === id))
    .filter((product): product is NonNullable<typeof product> => Boolean(product));

  return (
    <main className="wishlist-page">
      <div className="shell">
        <nav className="breadcrumbs">
          <Link to="/">Home</Link><span>/</span><span>Saved</span>
        </nav>

        <div className="wishlist-head">
          <div>
            <span className="eyebrow">For another day</span>
            <h1>Saved for <em>later.</em></h1>
            <p>{saved.length ? `${saved.length} ${saved.length === 1 ? "piece" : "pieces"} you’ve had your eye on.` : "The things you love, all in one quiet corner."}</p>
          </div>
          <span className="wishlist-head__icon" aria-hidden="true"><Heart size={28} /></span>
        </div>

        {!saved.length ? (
          <div className="wishlist-empty">
            <div className="wishlist-empty__art">
              <Heart size={40} />
              <span><Sparkles size={20} /></span>
            </div>
            <h2>Nothing saved yet.</h2>
            <p>Tap the heart on anything that catches your eye. We’ll keep it here while you think it over.</p>
            <Link to="/shop" className="btn btn--primary btn--lg">Find something good <ArrowRight size={16} /></Link>
            <div className="wishlist-empty__links">
              <Link to="/shop?sort=new">New arrivals</Link>
              <Link to="/shop?deals=1">This week’s offers</Link>
              <Link to="/shop?category=home">The home edit</Link>
            </div>
          </div>
        ) : (
          <>
            <div className="wishlist-toolbar">
              <p>Prices and availability are updated in real time.</p>
              {!user && <Link to="/login?redirect=/wishlist">Sign in to sync across devices <ArrowRight size={14} /></Link>}
            </div>
            <div className="product-grid product-grid--4 wishlist-grid">
              {saved.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
            <div className="wishlist-footer">
              <div>
                <ShoppingBag size={22} />
                <p><strong>Changed your mind?</strong> Move something straight to your bag when you’re ready.</p>
              </div>
              <Link to="/shop" className="btn btn--outline">Keep browsing <ArrowRight size={15} /></Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
