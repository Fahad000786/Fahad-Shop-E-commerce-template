import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  CartItem,
  CartLine,
  CustomerUser,
  Order,
  OrderItem,
  PaymentMethod,
  ToastMessage,
} from "../types";
import { getProduct, getVariant, products } from "../data/products";
import { addDays } from "../lib/format";
import { readStorage, writeStorage } from "../lib/storage";
import { apiMe, signOut, isAuthenticated } from "../lib/api";

const STORAGE = {
  cart: "fahad.cart.v1",
  wishlist: "fahad.wishlist.v1",
  orders: "fahad.orders.v1",
  user: "fahad.user.v1",
  recent: "fahad.recent.v1",
  coupon: "fahad.coupon.v1",
};

export interface Coupon {
  code: string;
  label: string;
  type: "percent" | "fixed" | "shipping";
  value: number;
  minOrder: number;
  maxDiscount?: number;
}

export const coupons: Coupon[] = [
  {
    code: "FAHAD10",
    label: "10% off your order",
    type: "percent",
    value: 10,
    minOrder: 5000,
    maxDiscount: 2500,
  },
  {
    code: "WELCOME500",
    label: "Rs. 500 off orders over Rs. 5,000",
    type: "fixed",
    value: 500,
    minOrder: 5000,
  },
  {
    code: "FREESHIP",
    label: "Free standard delivery",
    type: "shipping",
    value: 0,
    minOrder: 0,
  },
];

const demoOrderItems: OrderItem[] = [
  {
    productId: "aurora-anc-headphones",
    variantId: "aurora-midnight",
    productName: "Aurora ANC Headphones",
    variantName: "Midnight",
    image: "/images/p-headphones.webp",
    unitPrice: 18999,
    quantity: 1,
  },
  {
    productId: "radiance-face-serum",
    variantId: "radiance-30",
    productName: "Radiance Face Serum",
    variantName: "30 ml",
    image: "/images/p-serum.webp",
    unitPrice: 4999,
    quantity: 1,
  },
];

const seedOrders = (): Order[] => {
  const today = new Date();
  return [
    {
      id: "demo-order-1082",
      number: "FS-2026-01082",
      createdAt: addDays(today, -2).toISOString(),
      items: demoOrderItems,
      subtotal: 23998,
      discount: 0,
      shipping: 0,
      total: 23998,
      paymentMethod: "card",
      paymentLabel: "Visa ending 4242",
      status: "Shipped",
      address: {
        fullName: "Fahad Ahmed",
        phone: "+92 300 1234567",
        email: "demo@fahadshop.pk",
        line1: "House 24, Street 8",
        line2: "DHA Phase 5",
        city: "Lahore",
        province: "Punjab",
        postalCode: "54810",
        country: "Pakistan",
      },
      courier: "TCS Express",
      trackingNumber: "TCS-8842-1097",
      estimatedDelivery: addDays(today, 2).toISOString(),
      email: "demo@fahadshop.pk",
    },
    {
      id: "demo-order-1041",
      number: "FS-2026-01041",
      createdAt: addDays(today, -18).toISOString(),
      items: [
        {
          productId: "atlas-daypack",
          variantId: "atlas-charcoal",
          productName: "Atlas Daypack 22L",
          variantName: "Charcoal",
          image: "/images/p-backpack.webp",
          unitPrice: 7499,
          quantity: 1,
        },
      ],
      subtotal: 7499,
      discount: 0,
      shipping: 0,
      total: 7499,
      paymentMethod: "cod",
      paymentLabel: "Cash on delivery",
      status: "Delivered",
      address: {
        fullName: "Fahad Ahmed",
        phone: "+92 300 1234567",
        email: "demo@fahadshop.pk",
        line1: "House 24, Street 8",
        line2: "DHA Phase 5",
        city: "Lahore",
        province: "Punjab",
        postalCode: "54810",
        country: "Pakistan",
      },
      courier: "Leopards Courier",
      trackingNumber: "LEO-4402-8821",
      estimatedDelivery: addDays(today, -16).toISOString(),
      email: "demo@fahadshop.pk",
    },
  ];
};

interface NewOrderInput {
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentLabel: string;
  address: Order["address"];
  estimatedDelivery: string;
  email: string;
  status?: Order["status"];
}

interface ShopContextValue {
  products: typeof products;
  cart: CartItem[];
  cartLines: CartLine[];
  cartCount: number;
  subtotal: number;
  discount: number;
  appliedCoupon: Coupon | null;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (productId: string, variantId: string, quantity?: number, openDrawer?: boolean) => boolean;
  updateQuantity: (productId: string, variantId: string, quantity: number) => void;
  removeFromCart: (productId: string, variantId: string) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => { ok: boolean; message: string };
  removeCoupon: () => void;
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  user: CustomerUser | null;
  login: (email: string, name?: string) => void;
  logout: () => void;
  updateUser: (user: CustomerUser) => void;
  orders: Order[];
  createOrder: (input: NewOrderInput) => Order;
  updateOrderStatus: (orderId: string, status: Order["status"]) => void;
  getOrder: (orderId: string) => Order | undefined;
  toasts: ToastMessage[];
  pushToast: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: number) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  recentlyViewed: string[];
  markViewed: (productId: string) => void;
}

const ShopContext = createContext<ShopContextValue | null>(null);

export function ShopProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>(() => readStorage(STORAGE.cart, []));
  const [wishlist, setWishlist] = useState<string[]>(() => readStorage(STORAGE.wishlist, []));
  const [orders, setOrders] = useState<Order[]>(() => {
    const stored = readStorage<Order[] | null>(STORAGE.orders, null);
    return stored && stored.length ? stored : seedOrders();
  });
  const [user, setUser] = useState<CustomerUser | null>(() => {
    const stored = readStorage<CustomerUser | null>(STORAGE.user, null);
    // Only hydrate a local user when a backend access token is present, so a
    // demo sign-in does not survive a reload without a real session.
    return isAuthenticated() && stored ? stored : null;
  });
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(() =>
    readStorage<Coupon | null>(STORAGE.coupon, null),
  );
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() =>
    readStorage(STORAGE.recent, []),
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => writeStorage(STORAGE.cart, cart), [cart]);
  useEffect(() => writeStorage(STORAGE.wishlist, wishlist), [wishlist]);
  useEffect(() => writeStorage(STORAGE.orders, orders), [orders]);
  useEffect(() => writeStorage(STORAGE.user, user), [user]);
  useEffect(() => writeStorage(STORAGE.recent, recentlyViewed), [recentlyViewed]);
  useEffect(() => writeStorage(STORAGE.coupon, appliedCoupon), [appliedCoupon]);

  // Restore the user session from the backend on app load so a signed-in user
  // survives a page refresh. Falls back to null (and clears stale tokens) when
  // the session is expired or the backend is unreachable.
  useEffect(() => {
    let mounted = true;
    const restoreSession = async () => {
      if (!isAuthenticated()) {
        if (mounted) setUser(null);
        return;
      }
      try {
        const me = await apiMe();
        if (mounted) {
          setUser({
            name: me.full_name,
            email: me.email,
            phone: me.phone ?? undefined,
            joined: me.created_at,
          });
        }
      } catch {
        if (mounted) {
          signOut();
          setUser(null);
        }
      }
    };
    restoreSession();
    return () => {
      mounted = false;
    };
  }, []);

  const cartLines = useMemo<CartLine[]>(
    () =>
      cart
        .map((item) => {
          const product = getProduct(item.productId);
          if (!product) return null;
          const variant = getVariant(product, item.variantId);
          return {
            ...item,
            product,
            variant,
            lineTotal: variant.price * item.quantity,
          };
        })
        .filter((line): line is CartLine => Boolean(line)),
    [cart],
  );

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartLines.reduce((sum, line) => sum + line.lineTotal, 0);

  const discount = useMemo(() => {
    if (!appliedCoupon || subtotal < appliedCoupon.minOrder) return 0;
    if (appliedCoupon.type === "percent") {
      return Math.min(
        Math.round((subtotal * appliedCoupon.value) / 100),
        appliedCoupon.maxDiscount ?? Number.MAX_SAFE_INTEGER,
      );
    }
    if (appliedCoupon.type === "fixed") return appliedCoupon.value;
    return 0;
  }, [appliedCoupon, subtotal]);

  const pushToast = useCallback((toast: Omit<ToastMessage, "id">) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((current) => [...current, { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const addToCart = useCallback(
    (productId: string, variantId: string, quantity = 1, openDrawer = true) => {
      const product = getProduct(productId);
      if (!product) return false;
      const variant = getVariant(product, variantId);
      const existing = cart.find(
        (item) => item.productId === productId && item.variantId === variant.id,
      );
      const nextQuantity = (existing?.quantity ?? 0) + quantity;
      if (variant.stock <= 0 || nextQuantity > variant.stock) {
        pushToast({
          title: "That's all we have right now",
          description: `Only ${variant.stock} left in ${variant.label}.`,
          tone: "error",
        });
        return false;
      }
      setCart((current) => {
        const match = current.find(
          (item) => item.productId === productId && item.variantId === variant.id,
        );
        if (match) {
          return current.map((item) =>
            item === match ? { ...item, quantity: nextQuantity } : item,
          );
        }
        return [...current, { productId, variantId: variant.id, quantity }];
      });
      setCartOpen(openDrawer);
      return true;
    },
    [cart, pushToast],
  );

  const updateQuantity = useCallback((productId: string, variantId: string, quantity: number) => {
    setCart((current) =>
      current
        .map((item) => {
          if (item.productId !== productId || item.variantId !== variantId) return item;
          const product = getProduct(productId);
          const variant = product ? getVariant(product, variantId) : null;
          const max = variant?.stock ?? 1;
          return { ...item, quantity: Math.max(1, Math.min(quantity, max)) };
        })
        .filter((item) => item.quantity > 0),
    );
  }, []);

  const removeFromCart = useCallback((productId: string, variantId: string) => {
    setCart((current) =>
      current.filter(
        (item) => !(item.productId === productId && item.variantId === variantId),
      ),
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, []);

  const applyCoupon = useCallback(
    (rawCode: string) => {
      const code = rawCode.trim().toUpperCase();
      const coupon = coupons.find((item) => item.code === code);
      if (!coupon) {
        return { ok: false, message: "That code doesn't look familiar. Try FAHAD10." };
      }
      if (subtotal < coupon.minOrder) {
        return {
          ok: false,
          message: `This code needs a minimum order of Rs. ${coupon.minOrder.toLocaleString("en-PK")}.`,
        };
      }
      setAppliedCoupon(coupon);
      return { ok: true, message: `${coupon.code} applied — ${coupon.label}.` };
    },
    [subtotal],
  );

  const removeCoupon = useCallback(() => setAppliedCoupon(null), []);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlist((current) => {
        const exists = current.includes(productId);
        pushToast({
          title: exists ? "Removed from your saved list" : "Saved for later",
          description: exists
            ? undefined
            : "Find it under Saved in your account.",
          tone: "success",
        });
        return exists ? current.filter((id) => id !== productId) : [...current, productId];
      });
    },
    [pushToast],
  );

  const isWishlisted = useCallback(
    (productId: string) => wishlist.includes(productId),
    [wishlist],
  );

  const login = useCallback(
    (email: string, name?: string) => {
      const isDemo = email.toLowerCase() === "demo@fahadshop.pk";
      const derivedName = name?.trim()
        ? name.trim()
        : isDemo
          ? "Fahad Ahmed"
          : email
              .split("@")[0]
              .split(/[._-]/)
              .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
              .join(" ");
      const nextUser: CustomerUser = {
        name: derivedName,
        email,
        phone: isDemo ? "+92 300 1234567" : undefined,
        joined: isDemo ? "March 2025" : new Date().toISOString(),
      };
      setUser(nextUser);
      pushToast({
        title: isDemo ? "Welcome back, Fahad" : `Welcome, ${derivedName.split(" ")[0]}`,
        description: "Your cart and saved items are right where you left them.",
        tone: "success",
      });
    },
    [pushToast],
  );

  const logout = useCallback(() => {
    setUser(null);
    pushToast({ title: "You're signed out", tone: "info" });
  }, [pushToast]);

  const updateUser = useCallback(
    (nextUser: CustomerUser) => {
      setUser(nextUser);
      pushToast({ title: "Profile updated", tone: "success" });
    },
    [pushToast],
  );

  const createOrder = useCallback(
    (input: NewOrderInput) => {
      const sequence = 1100 + orders.length + 1;
      const order: Order = {
        ...input,
        id: `order-${Date.now()}`,
        number: `FS-2026-${String(sequence).padStart(5, "0")}`,
        createdAt: new Date().toISOString(),
        status: input.status ?? (input.paymentMethod === "cod" ? "Processing" : "Processing"),
        trackingNumber: undefined,
        courier: undefined,
      };
      setOrders((current) => [order, ...current]);
      return order;
    },
    [orders.length],
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: Order["status"]) => {
      setOrders((current) =>
        current.map((order) => (order.id === orderId ? { ...order, status } : order)),
      );
      pushToast({ title: `Order updated to ${status}`, tone: "success" });
    },
    [pushToast],
  );

  const getOrder = useCallback(
    (orderId: string) => orders.find((order) => order.id === orderId || order.number === orderId),
    [orders],
  );

  const markViewed = useCallback((productId: string) => {
    setRecentlyViewed((current) => [productId, ...current.filter((id) => id !== productId)].slice(0, 6));
  }, []);

  const value: ShopContextValue = {
    products,
    cart,
    cartLines,
    cartCount,
    subtotal,
    discount,
    appliedCoupon,
    cartOpen,
    setCartOpen,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    applyCoupon,
    removeCoupon,
    wishlist,
    toggleWishlist,
    isWishlisted,
    user,
    login,
    logout,
    updateUser,
    orders,
    createOrder,
    updateOrderStatus,
    getOrder,
    toasts,
    pushToast,
    dismissToast,
    searchOpen,
    setSearchOpen,
    recentlyViewed,
    markViewed,
  };

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

export function useShop() {
  const context = useContext(ShopContext);
  if (!context) throw new Error("useShop must be used inside ShopProvider");
  return context;
}
