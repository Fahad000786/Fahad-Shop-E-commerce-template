import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  ChevronDown,
  Heart,
  MapPin,
  Menu,
  Search,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";
import { useShop } from "../../context/ShopContext";
import { BrandMark } from "./BrandMark";
import { categories } from "../../data/products";

const primaryLinks = [
  { to: "/shop", label: "Shop all" },
  { to: "/shop?sort=new", label: "New in" },
  { to: "/shop?category=tech", label: "Tech" },
  { to: "/shop?category=home", label: "Home" },
  { to: "/shop?category=beauty", label: "Beauty" },
  { to: "/shop?deals=1", label: "Offers", accent: true },
];

export function Header() {
  const { cartCount, setCartOpen, setSearchOpen, wishlist, user } = useShop();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
      <div className="announcement">
        <div className="announcement__inner shell">
          <span className="announcement__location">
            <MapPin size={13} /> Deliver to Pakistan
          </span>
          <p>
            Free delivery on orders over Rs. 5,000
            <span className="announcement__sep" />
            <Link to="/returns">7-day easy returns</Link>
          </p>
          <Link to="/contact" className="announcement__help">
            Need help?
          </Link>
        </div>
      </div>

      <header className="site-header">
        <div className="shell site-header__inner">
          <button
            type="button"
            className="icon-btn site-header__menu"
            aria-label="Open menu"
            onClick={() => setMobileOpen(true)}
          >
            <Menu size={21} />
          </button>

          <BrandMark />

          <nav className="main-nav" aria-label="Main navigation">
            {primaryLinks.map((link) => (
              <NavLink
                key={link.label}
                to={link.to}
                className={({ isActive }) =>
                  `main-nav__link ${link.accent ? "main-nav__link--accent" : ""} ${isActive && link.to === "/shop" ? "is-active" : ""}`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <div className="nav-dropdown">
              <button type="button" className="main-nav__link nav-dropdown__trigger">
                More <ChevronDown size={13} />
              </button>
              <div className="nav-dropdown__panel">
                {categories.map((category) => (
                  <Link key={category.id} to={`/shop?category=${category.id}`}>
                    {category.name}
                    <span>{category.description}</span>
                  </Link>
                ))}
                <Link to="/about">Our story</Link>
                <Link to="/faq">Help & FAQ</Link>
              </div>
            </div>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="header-search"
              onClick={() => setSearchOpen(true)}
              aria-label="Search products"
            >
              <Search size={17} />
              <span>Search</span>
              <kbd>⌘ K</kbd>
            </button>
            <button
              type="button"
              className="icon-btn header-actions__mobile-search"
              aria-label="Search products"
              onClick={() => setSearchOpen(true)}
            >
              <Search size={20} />
            </button>
            <Link to="/wishlist" className="icon-btn header-action" aria-label="Saved items">
              <Heart size={20} />
              {wishlist.length > 0 && <span className="count-dot">{wishlist.length}</span>}
            </Link>
            <Link
              to={user ? "/account" : "/login"}
              className="icon-btn header-action header-action--account"
              aria-label={user ? "Your account" : "Sign in"}
            >
              <UserRound size={20} />
            </Link>
            <button
              type="button"
              className="icon-btn header-action header-action--bag"
              aria-label={`Open cart with ${cartCount} items`}
              onClick={() => setCartOpen(true)}
            >
              <ShoppingBag size={20} />
              {cartCount > 0 && <span className="count-dot">{cartCount}</span>}
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div className="mobile-menu">
          <div className="mobile-menu__top shell">
            <BrandMark />
            <button
              type="button"
              className="icon-btn"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
            >
              <X size={22} />
            </button>
          </div>
          <div className="mobile-menu__body shell">
            <p className="eyebrow">Explore Fahad Shop</p>
            <nav aria-label="Mobile navigation">
              {primaryLinks.map((link, index) => (
                <Link
                  key={link.label}
                  to={link.to}
                  className={link.accent ? "is-accent" : ""}
                  style={{ animationDelay: `${index * 35}ms` }}
                >
                  <span>{link.label}</span>
                  <span className="mobile-menu__index">0{index + 1}</span>
                </Link>
              ))}
            </nav>
            <div className="mobile-menu__categories">
              <p className="eyebrow">Shop by category</p>
              <div>
                {categories.map((category) => (
                  <Link key={category.id} to={`/shop?category=${category.id}`}>
                    {category.shortName}
                  </Link>
                ))}
              </div>
            </div>
            <div className="mobile-menu__utility">
              <Link to={user ? "/account" : "/login"}>{user ? "My account" : "Sign in"}</Link>
              <Link to="/wishlist">Saved items ({wishlist.length})</Link>
              <Link to="/track">Track an order</Link>
              <Link to="/contact">Contact us</Link>
            </div>
            <div className="mobile-menu__footer">
              <span>Lahore · Karachi · Islamabad</span>
              <a href="mailto:hello@fahadshop.pk">hello@fahadshop.pk</a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
