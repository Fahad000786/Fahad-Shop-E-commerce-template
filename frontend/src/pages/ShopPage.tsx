import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  ChevronDown,
  SearchX,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { categories, categoryName, products } from "../data/products";
import { ProductCard } from "../components/ui/ProductCard";
import { Drawer } from "../components/ui/Drawer";
import { formatPrice } from "../lib/format";
import { useShop } from "../context/ShopContext";

type SortKey = "featured" | "new" | "price-asc" | "price-desc" | "rating";

const sortOptions: Array<{ value: SortKey; label: string }> = [
  { value: "featured", label: "Featured" },
  { value: "new", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "rating", label: "Top rated" },
];

const PRICE_MAX = 90000;

export function ShopPage() {
  const [searchParams] = useSearchParams();
  const [category, setCategory] = useState("all");
  const [brands, setBrands] = useState<string[]>([]);
  const [maxPrice, setMaxPrice] = useState(PRICE_MAX);
  const [minRating, setMinRating] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>("featured");
  const [filterOpen, setFilterOpen] = useState(false);
  const { setSearchOpen } = useShop();

  const query = searchParams.get("q") ?? "";
  const dealsOnly = searchParams.get("deals") === "1";
  const requestedCategory = searchParams.get("category");
  const requestedSort = searchParams.get("sort");

  useEffect(() => {
    setCategory(requestedCategory && categories.some((item) => item.id === requestedCategory) ? requestedCategory : "all");
    if (requestedSort === "new") setSort("new");
    if (requestedSort === "popular") setSort("rating");
    if (!requestedSort) setSort("featured");
  }, [requestedCategory, requestedSort]);

  const availableBrands = useMemo(() => {
    const relevant = category === "all" ? products : products.filter((product) => product.category === category);
    return Array.from(new Set(relevant.map((product) => product.brand))).sort();
  }, [category]);

  const filteredProducts = useMemo(() => {
    let result = products.filter((product) => {
      if (dealsOnly && !product.compareAt) return false;
      if (category !== "all" && product.category !== category) return false;
      if (brands.length && !brands.includes(product.brand)) return false;
      if (product.price > maxPrice) return false;
      if (minRating > 0 && product.rating < minRating) return false;
      if (inStockOnly && !product.variants.some((variant) => variant.stock > 0)) return false;
      if (query) {
        const haystack = `${product.name} ${product.brand} ${categoryName(product.category)} ${product.description}`.toLowerCase();
        if (!haystack.includes(query.toLowerCase())) return false;
      }
      return true;
    });

    switch (sort) {
      case "new":
        result = [...result].sort((a, b) => Number(Boolean(b.isNew)) - Number(Boolean(a.isNew)));
        break;
      case "price-asc":
        result = [...result].sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        result = [...result].sort((a, b) => b.price - a.price);
        break;
      case "rating":
        result = [...result].sort((a, b) => b.rating - a.rating);
        break;
      default:
        break;
    }
    return result;
  }, [brands, category, dealsOnly, inStockOnly, maxPrice, minRating, query, sort]);

  const activeFilterCount =
    (category !== "all" ? 1 : 0) +
    brands.length +
    (maxPrice < PRICE_MAX ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (inStockOnly ? 1 : 0);

  const resetFilters = () => {
    setCategory("all");
    setBrands([]);
    setMaxPrice(PRICE_MAX);
    setMinRating(0);
    setInStockOnly(false);
  };

  const title = query
    ? `Results for “${query}”`
    : dealsOnly
      ? "The offer edit"
      : category !== "all"
        ? categoryName(category)
        : "All good things";

  const filters = (
    <div className="filters">
      <div className="filters__group">
        <h3>Category</h3>
        <div className="filters__category-list">
          <button
            type="button"
            className={category === "all" ? "is-active" : ""}
            onClick={() => {
              setCategory("all");
              setBrands([]);
            }}
          >
            <span>All products</span>
            <small>{products.length}</small>
          </button>
          {categories.map((item) => (
            <button
              key={item.id}
              type="button"
              className={category === item.id ? "is-active" : ""}
              onClick={() => {
                setCategory(item.id);
                setBrands([]);
              }}
            >
              <span>{item.name}</span>
              <small>{products.filter((product) => product.category === item.id).length}</small>
            </button>
          ))}
        </div>
      </div>

      <div className="filters__group">
        <div className="filters__group-title">
          <h3>Price</h3>
          <span>Up to {formatPrice(maxPrice)}</span>
        </div>
        <input
          type="range"
          min={3000}
          max={PRICE_MAX}
          step={500}
          value={maxPrice}
          onChange={(event) => setMaxPrice(Number(event.target.value))}
          className="price-range"
          aria-label="Maximum price"
        />
        <div className="filters__range-labels">
          <span>Rs. 3,000</span>
          <span>Rs. 90,000</span>
        </div>
      </div>

      <div className="filters__group">
        <h3>Brand</h3>
        <div className="filters__checkbox-list">
          {availableBrands.map((brand) => (
            <label key={brand} className="checkbox-row">
              <input
                type="checkbox"
                checked={brands.includes(brand)}
                onChange={() =>
                  setBrands((current) =>
                    current.includes(brand)
                      ? current.filter((item) => item !== brand)
                      : [...current, brand],
                  )
                }
              />
              <span className="checkbox-custom" aria-hidden="true" />
              <span>{brand}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="filters__group">
        <h3>Rating</h3>
        <div className="filters__pills">
          {[0, 4, 4.5].map((rating) => (
            <button
              key={rating}
              type="button"
              className={minRating === rating ? "is-active" : ""}
              onClick={() => setMinRating(rating)}
            >
              {rating === 0 ? "Any rating" : `${rating}+ stars`}
            </button>
          ))}
        </div>
      </div>

      <div className="filters__group">
        <h3>Availability</h3>
        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(event) => setInStockOnly(event.target.checked)}
          />
          <span className="checkbox-custom" aria-hidden="true" />
          <span>In stock only</span>
        </label>
      </div>

      {activeFilterCount > 0 && (
        <button type="button" className="filters__reset" onClick={resetFilters}>
          Clear all filters
        </button>
      )}
    </div>
  );

  return (
    <main className="shop-page">
      <div className="shop-banner">
        <div className="shell">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Shop</span>
            {category !== "all" && (
              <>
                <span>/</span>
                <span>{categoryName(category)}</span>
              </>
            )}
          </nav>
          <div className="shop-banner__row">
            <div>
              <span className="eyebrow">Considered, not crowded</span>
              <h1>{title}</h1>
              <p>
                {query
                  ? `We found ${filteredProducts.length} ${filteredProducts.length === 1 ? "piece" : "pieces"} that match your search.`
                  : dealsOnly
                    ? "The pieces we love, with a little less on the price tag. For a limited time."
                    : "Useful, beautiful things for the everyday. Every piece chosen with intention."}
              </p>
            </div>
            <div className="shop-banner__art" aria-hidden="true">
              <span>F</span>
              <Sparkles size={28} />
            </div>
          </div>
        </div>
      </div>

      <div className="shell shop-layout">
        <aside className="shop-sidebar" aria-label="Product filters">
          <div className="shop-sidebar__head">
            <h2>Filters {activeFilterCount > 0 && <span>{activeFilterCount}</span>}</h2>
            {activeFilterCount > 0 && (
              <button type="button" onClick={resetFilters}>Reset</button>
            )}
          </div>
          {filters}
          <div className="shop-sidebar__help">
            <Sparkles size={17} />
            <p>Not sure where to start?<br /><strong>Ask Fahad Assistant</strong> in the corner.</p>
          </div>
        </aside>

        <div className="shop-results">
          <div className="shop-toolbar">
            <div className="shop-toolbar__left">
              <button type="button" className="btn btn--outline btn--sm shop-filter-btn" onClick={() => setFilterOpen(true)}>
                <SlidersHorizontal size={15} /> Filters
                {activeFilterCount > 0 && <span className="filter-count">{activeFilterCount}</span>}
              </button>
              <span className="shop-count">{filteredProducts.length} products</span>
            </div>
            <div className="shop-toolbar__right">
              <button type="button" className="shop-toolbar__search" onClick={() => setSearchOpen(true)}>
                Search within results
              </button>
              <label className="sort-select">
                <span>Sort by</span>
                <select value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
                  {sortOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
                <ChevronDown size={14} />
              </label>
            </div>
          </div>

          {(activeFilterCount > 0 || query) && (
            <div className="active-filters">
              {query && (
                <span className="filter-chip">
                  “{query}”
                  <Link to="/shop" aria-label="Clear search"><X size={12} /></Link>
                </span>
              )}
              {category !== "all" && (
                <button type="button" className="filter-chip" onClick={() => setCategory("all")}>
                  {categoryName(category)} <X size={12} />
                </button>
              )}
              {brands.map((brand) => (
                <button
                  key={brand}
                  type="button"
                  className="filter-chip"
                  onClick={() => setBrands((current) => current.filter((item) => item !== brand))}
                >
                  {brand} <X size={12} />
                </button>
              ))}
              {maxPrice < PRICE_MAX && (
                <button type="button" className="filter-chip" onClick={() => setMaxPrice(PRICE_MAX)}>
                  Under {formatPrice(maxPrice)} <X size={12} />
                </button>
              )}
              {minRating > 0 && (
                <button type="button" className="filter-chip" onClick={() => setMinRating(0)}>
                  {minRating}+ stars <X size={12} />
                </button>
              )}
              {inStockOnly && (
                <button type="button" className="filter-chip" onClick={() => setInStockOnly(false)}>
                  In stock <X size={12} />
                </button>
              )}
              <button type="button" className="active-filters__clear" onClick={resetFilters}>
                Clear all
              </button>
            </div>
          )}

          {filteredProducts.length ? (
            <div className="product-grid product-grid--3 shop-grid">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <span className="empty-state__icon"><SearchX size={30} /></span>
              <h2>Nothing matches just yet.</h2>
              <p>Try removing a filter or broadening your search. There are plenty more good things to find.</p>
              <div className="empty-state__actions">
                <button type="button" className="btn btn--primary" onClick={resetFilters}>
                  Clear filters
                </button>
                <Link to="/shop" className="btn btn--outline">Browse everything</Link>
              </div>
            </div>
          )}

          {filteredProducts.length > 0 && (
            <div className="shop-footer-note">
              <p>You’ve seen all {filteredProducts.length} pieces in this edit.</p>
              <Link to="/shop?sort=new">Looking for something new? <ArrowRight size={14} /></Link>
            </div>
          )}
        </div>
      </div>

      <Drawer
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        title="Filters"
        eyebrow={`${filteredProducts.length} products`}
        className="filter-drawer"
        footer={
          <div className="filter-drawer__actions">
            <button type="button" className="btn btn--ghost" onClick={resetFilters}>Clear all</button>
            <button type="button" className="btn btn--primary" onClick={() => setFilterOpen(false)}>
              Show {filteredProducts.length} products
            </button>
          </div>
        }
      >
        {filters}
      </Drawer>
    </main>
  );
}
