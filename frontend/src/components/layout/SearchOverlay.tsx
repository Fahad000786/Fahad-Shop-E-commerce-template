import { useDeferredValue, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Search, X } from "lucide-react";
import { useShop } from "../../context/ShopContext";
import { searchProducts, products } from "../../data/products";
import { formatPrice } from "../../lib/format";

const popularSearches = ["Headphones", "Smartwatch", "Home", "Under 10,000", "Beauty"];

export function SearchOverlay() {
  const { searchOpen, setSearchOpen } = useShop();
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const results = searchProducts(deferredQuery).slice(0, 6);
  const isBudgetSearch = /under|below|less than/i.test(deferredQuery);
  const budget = Number(deferredQuery.match(/[\d,]+/)?.[0]?.replace(/,/g, "") ?? 0);

  useEffect(() => {
    if (!searchOpen) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 80);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSearchOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [searchOpen, setSearchOpen]);

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, [setSearchOpen]);

  if (!searchOpen) return null;

  const close = () => {
    setSearchOpen(false);
    setQuery("");
  };

  const submit = () => {
    if (!query.trim()) return;
    navigate(`/shop?q=${encodeURIComponent(query.trim())}`);
    close();
  };

  const productsToShow =
    isBudgetSearch && budget > 0
      ? products.filter((product) => product.price <= budget).slice(0, 6)
      : results;

  return (
    <div className="search-layer" role="dialog" aria-modal="true" aria-label="Search products">
      <button className="search-layer__backdrop" onClick={close} aria-label="Close search" />
      <div className="search-panel">
        <div className="search-panel__bar">
          <Search size={21} />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") submit();
            }}
            placeholder="What are you looking for?"
            aria-label="Search products"
          />
          <button type="button" className="icon-btn" onClick={close} aria-label="Close search">
            <X size={20} />
          </button>
        </div>

        {!query && (
          <div className="search-panel__empty">
            <p className="eyebrow">Popular right now</p>
            <div className="search-tags">
              {popularSearches.map((term) => (
                <button
                  type="button"
                  key={term}
                  onClick={() => setQuery(term === "Under 10,000" ? "under 10000" : term)}
                >
                  {term}
                </button>
              ))}
            </div>
            <div className="search-panel__tip">
              <span>Try “a gift for a new home”</span>
              <span className="search-panel__hint">Ask our assistant for ideas</span>
            </div>
          </div>
        )}

        {query && (
          <div className="search-results">
            <div className="search-results__top">
              <p className="eyebrow">{productsToShow.length ? "Products" : "No matches"}</p>
              {productsToShow.length > 0 && (
                <button type="button" onClick={submit}>
                  See all results <ArrowRight size={14} />
                </button>
              )}
            </div>
            {productsToShow.length ? (
              <div className="search-results__grid">
                {productsToShow.map((product) => (
                  <Link
                    key={product.id}
                    to={`/product/${product.slug}`}
                    className="search-result"
                    onClick={close}
                  >
                    <img src={product.images[0]} alt="" />
                    <span>
                      <strong>{product.name}</strong>
                      <small>
                        {product.brand} · {formatPrice(product.price)}
                      </small>
                    </span>
                    <ArrowRight size={16} />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="search-results__none">
                <p>We couldn’t find anything for “{query}”.</p>
                <span>Try a broader term, or ask Fahad Assistant in the corner.</span>
              </div>
            )}
          </div>
        )}

        <div className="search-panel__footer">
          <span><kbd>esc</kbd> to close</span>
          <span><kbd>↵</kbd> to search all</span>
        </div>
      </div>
    </div>
  );
}
