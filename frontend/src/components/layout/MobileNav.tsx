import { NavLink } from "react-router-dom";
import { Heart, Home, Search, ShoppingBag, UserRound } from "lucide-react";
import { useShop } from "../../context/ShopContext";

export function MobileNav() {
  const { setSearchOpen, setCartOpen, cartCount, wishlist, user } = useShop();

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile quick navigation">
      <NavLink to="/" end>
        <Home size={19} />
        <span>Home</span>
      </NavLink>
      <button type="button" onClick={() => setSearchOpen(true)}>
        <Search size={19} />
        <span>Search</span>
      </button>
      <NavLink to="/wishlist">
        <Heart size={19} />
        <span>Saved</span>
        {wishlist.length > 0 && <i>{wishlist.length}</i>}
      </NavLink>
      <NavLink to={user ? "/account" : "/login"}>
        <UserRound size={19} />
        <span>Account</span>
      </NavLink>
      <button type="button" onClick={() => setCartOpen(true)}>
        <ShoppingBag size={19} />
        <span>Bag</span>
        {cartCount > 0 && <i>{cartCount}</i>}
      </button>
    </nav>
  );
}
