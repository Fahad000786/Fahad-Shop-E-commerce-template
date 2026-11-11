/**
 * Fahad Shop — API client layer.
 *
 * Thin wrapper over fetch that talks to the FastAPI backend.
 * - Attaches the JWT access token from localStorage on every request.
 * - Refreshes the access token transparently when it expires (401).
 * - Parses JSON bodies and throws structured errors on non-ok responses.
 *
 * All monetary amounts are expressed in minor currency units (paisa for PKR)
 * as integers — never floats — matching the backend.
 */

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";

const TOKEN_KEY = "fahad.access_token";
const REFRESH_KEY = "fahad.refresh_token";

export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

interface ApiErrorInfo {
  code?: string;
  message?: string;
  details?: Record<string, unknown>;
}

export class ApiError extends Error {
  status: number;
  code: string;
  details: Record<string, unknown>;

  constructor(status: number, message: string, code = "error", details = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function getAccessToken(): string | null {
  if (typeof localStorage === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

function getRefreshToken(): string | null {
  if (typeof localStorage === "undefined") return null;
  return localStorage.getItem(REFRESH_KEY);
}

function setTokens(access: string, refresh: string) {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(TOKEN_KEY, access);
  localStorage.setItem(REFRESH_KEY, refresh);
}

function clearTokens() {
  if (typeof localStorage === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_KEY);
}

let isRefreshing = false;
let refreshPromise: Promise<string | null> = Promise.resolve(null);

async function refreshAccessToken(): Promise<string | null> {
  if (isRefreshing) return refreshPromise;
  isRefreshing = true;
  const refresh = getRefreshToken();
  if (!refresh) {
    isRefreshing = false;
    clearTokens();
    return null;
  }
  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refresh }),
      });
      if (!res.ok) {
        clearTokens();
        return null;
      }
      const data = await res.json();
      setTokens(data.access_token, data.refresh_token);
      return data.access_token;
    } finally {
      isRefreshing = false;
    }
  })();
  return refreshPromise;
}

async function request(
  input: string,
  init: RequestInit = {},
): Promise<Response> {
  const headers: Record<string, string> = {};
  if (init.body && !(init.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  const token = getAccessToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (init.headers) {
    for (const [k, v] of Object.entries(init.headers as Record<string, string>)) {
      headers[k] = v;
    }
  }

  const res = await fetch(`${API_BASE}${input}`, {
    ...init,
    headers,
  });

  // Transparent access-token refresh on 401.
  if (res.status === 401 && token) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      headers["Authorization"] = `Bearer ${newToken}`;
      return fetch(`${API_BASE}${input}`, { ...init, headers });
    }
    clearTokens();
    if (typeof window !== "undefined" && window.location.pathname !== "/login") {
      window.location.href = "/login";
    }
    throw new ApiError(401, "Session expired. Please sign in again.", "auth.session_expired");
  }

  return res;
}

async function json<T>(res: Response): Promise<T> {
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return (await res.json()) as T;
  }
  return (await res.text()) as unknown as T;
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let info: ApiErrorInfo = { message: res.statusText };
    try {
      info = (await res.json()) as ApiErrorInfo;
    } catch {
      // ignore
    }
    throw new ApiError(
      res.status,
      info.message || `Request failed (${res.status})`,
      info.code || "error",
      info.details || {},
    );
  }
  return json<T>(res);
}

// ---------------------------------------------------------------------------
// Typed API functions
// ---------------------------------------------------------------------------

export interface ProductVariant {
  id: string;
  name: string;
  sku: string;
  price_adjustment_minor_units: number;
  stock_quantity: number;
  reserved_quantity: number;
  available_stock: number;
  low_stock_threshold: number;
  is_active: boolean;
}

export interface Product {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string;
  short_description?: string;
  sku?: string;
  brand?: string;
  base_price_minor_units: number;
  compare_at_price_minor_units?: number;
  images: string[];
  specifications?: Record<string, unknown>;
  status: string;
  featured: boolean;
  variants: ProductVariant[];
  avg_rating?: number;
  review_count: number;
}

export interface ProductListResponse {
  items: Product[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image_url?: string;
  parent_id?: string;
  is_active: boolean;
}

export interface CartItem {
  id: string;
  variant_id: string;
  variant_name: string;
  product_id: string;
  product_name: string;
  product_slug: string;
  image_url?: string;
  unit_price_minor_units: number;
  quantity: number;
  line_total_minor_units: number;
}

export interface Cart {
  id: string;
  user_id?: string;
  items: CartItem[];
  item_count: number;
  subtotal_minor_units: number;
}

export interface User {
  id: string;
  email: string;
  full_name: string;
  phone?: string;
  role: string;
  is_active: boolean;
  is_email_verified: boolean;
  created_at: string;
}

export interface Token {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface Address {
  id: string;
  user_id: string;
  label?: string;
  recipient_name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  province: string;
  postal_code: string;
  country: string;
  is_default: boolean;
}

export interface OrderItem {
  id: string;
  product_id?: string;
  variant_id?: string;
  product_name: string;
  variant_name?: string;
  sku?: string;
  image_url?: string;
  unit_price_minor_units: number;
  quantity: number;
  line_total_minor_units: number;
}

export interface Order {
  id: string;
  number: string;
  status: string;
  payment_status: string;
  subtotal_minor_units: number;
  discount_minor_units: number;
  shipping_minor_units: number;
  tax_minor_units: number;
  grand_total_minor_units: number;
  currency: string;
  payment_method: string;
  payment_label?: string;
  coupon_code?: string;
  tracking_number?: string;
  estimated_delivery?: string;
  items: OrderItem[];
  shipping_address_snapshot: Address;
  created_at: string;
  updated_at: string;
}

// ---- Auth ----
export async function apiRegister(payload: {
  full_name: string;
  email: string;
  phone?: string;
  password: string;
}): Promise<Token> {
  const res = await request("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return handleResponse<Token>(res);
}

export async function apiLogin(payload: {
  email: string;
  password: string;
}): Promise<Token> {
  const res = await request("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  const data = await handleResponse<Token>(res);
  setTokens(data.access_token, data.refresh_token);
  return data;
}

export async function apiRefresh(): Promise<Token> {
  const res = await request("/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refresh_token: getRefreshToken() }),
  });
  const data = await handleResponse<Token>(res);
  setTokens(data.access_token, data.refresh_token);
  return data;
}

export async function apiLogout(): Promise<void> {
  const refresh = getRefreshToken();
  if (refresh) {
    try {
      await request("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refresh_token: refresh }),
      });
    } catch {
      // ignore — logout is best effort
    }
  }
  clearTokens();
}

export async function apiMe(): Promise<User> {
  const res = await request("/users/me");
  return handleResponse<User>(res);
}

export async function apiChangePassword(payload: {
  current_password: string;
  new_password: string;
}): Promise<void> {
  const res = await request("/auth/password/change", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return handleResponse<void>(res);
}

export async function apiForgotPassword(email: string): Promise<void> {
  const res = await request("/auth/password/forgot", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
  return handleResponse<void>(res);
}

export async function apiResetPassword(payload: {
  token: string;
  new_password: string;
}): Promise<void> {
  const res = await request("/auth/password/reset", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return handleResponse<void>(res);
}

// ---- Products ----
export async function apiListProducts(params?: {
  page?: number;
  page_size?: number;
  featured?: boolean;
  search?: string;
  min_price?: number;
  max_price?: number;
}): Promise<ProductListResponse> {
  const qs = new URLSearchParams();
  if (params?.page) qs.set("page", String(params.page));
  if (params?.page_size) qs.set("page_size", String(params.page_size));
  if (params?.featured !== undefined) qs.set("featured", String(params.featured));
  if (params?.search) qs.set("search", params.search);
  if (params?.min_price !== undefined) qs.set("min_price", String(params.min_price));
  if (params?.max_price !== undefined) qs.set("max_price", String(params.max_price));
  const res = await request(`/products/?${qs.toString()}`);
  return handleResponse<ProductListResponse>(res);
}

export async function apiGetProduct(slug: string): Promise<Product> {
  const res = await request(`/products/${encodeURIComponent(slug)}`);
  return handleResponse<Product>(res);
}

export async function apiFeaturedProducts(limit = 10): Promise<Product[]> {
  const res = await request(`/products/featured?limit=${limit}`);
  return handleResponse<Product[]>(res);
}

export async function apiSearchProducts(
  q: string,
  params?: { page?: number; page_size?: number },
): Promise<ProductListResponse> {
  const qs = new URLSearchParams({ q });
  if (params?.page) qs.set("page", String(params.page));
  if (params?.page_size) qs.set("page_size", String(params.page_size));
  const res = await request(`/products/search?${qs.toString()}`);
  return handleResponse<ProductListResponse>(res);
}

// ---- Categories ----
export async function apiListCategories(includeInactive = false): Promise<Category[]> {
  const qs = new URLSearchParams();
  if (includeInactive) qs.set("include_inactive", "true");
  const res = await request(`/categories/?${qs.toString()}`);
  return handleResponse<Category[]>(res);
}

export async function apiGetCategory(slug: string): Promise<Category> {
  const res = await request(`/categories/${encodeURIComponent(slug)}`);
  return handleResponse<Category>(res);
}

// ---- Cart ----
export async function apiGetCart(sessionId?: string): Promise<Cart> {
  const headers: Record<string, string> = {};
  if (sessionId) headers["x-session-id"] = sessionId;
  const res = await request("/cart/", { headers });
  return handleResponse<Cart>(res);
}

export async function apiAddToCart(payload: {
  variant_id: string;
  quantity: number;
  sessionId?: string;
}): Promise<Cart> {
  const headers: Record<string, string> = {};
  if (payload.sessionId) headers["x-session-id"] = payload.sessionId;
  const res = await request("/cart/items", {
    method: "POST",
    headers,
    body: JSON.stringify({
      variant_id: payload.variant_id,
      quantity: payload.quantity,
    }),
  });
  return handleResponse<Cart>(res);
}

export async function apiUpdateCartQuantity(
  variantId: string,
  quantity: number,
  sessionId?: string,
): Promise<Cart> {
  const headers: Record<string, string> = {};
  if (sessionId) headers["x-session-id"] = sessionId;
  const res = await request(`/cart/items/${encodeURIComponent(variantId)}`, {
    method: "PUT",
    headers,
    body: JSON.stringify({ quantity }),
  });
  return handleResponse<Cart>(res);
}

export async function apiRemoveFromCart(
  variantId: string,
  sessionId?: string,
): Promise<Cart> {
  const headers: Record<string, string> = {};
  if (sessionId) headers["x-session-id"] = sessionId;
  const res = await request(`/cart/items/${encodeURIComponent(variantId)}`, {
    method: "DELETE",
    headers,
  });
  return handleResponse<Cart>(res);
}

export async function apiClearCart(sessionId?: string): Promise<Cart> {
  const headers: Record<string, string> = {};
  if (sessionId) headers["x-session-id"] = sessionId;
  const res = await request("/cart/", { method: "DELETE", headers });
  return handleResponse<Cart>(res);
}

// ---- Wishlist ----
export async function apiListWishlist(): Promise<Product[]> {
  const res = await request("/wishlist/");
  return handleResponse<Product[]>(res);
}

export async function apiToggleWishlist(productId: string): Promise<{
  added: boolean;
  product_id: string;
}> {
  const res = await request(`/wishlist/${encodeURIComponent(productId)}`, {
    method: "POST",
  });
  return handleResponse<{ added: boolean; product_id: string }>(res);
}

// ---- Checkout / Orders ----
export interface CheckoutAddress {
  recipient_name: string;
  phone: string;
  email?: string;
  line1: string;
  line2?: string;
  city: string;
  province: string;
  postal_code: string;
  country: string;
}

export interface CheckoutItem {
  variant_id: string;
  quantity: number;
}

export interface CheckoutCreate {
  items: CheckoutItem[];
  shipping_address: CheckoutAddress;
  shipping_method?: string;
  payment_method?: string;
  coupon_code?: string;
  idempotency_key?: string;
}

export async function apiCreateOrder(payload: CheckoutCreate): Promise<Order> {
  const res = await request("/checkout/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return handleResponse<Order>(res);
}

export async function apiListOrders(params?: { skip?: number; limit?: number }): Promise<Order[]> {
  const qs = new URLSearchParams();
  if (params?.skip) qs.set("skip", String(params.skip));
  if (params?.limit) qs.set("limit", String(params.limit));
  const res = await request(`/orders/?${qs.toString()}`);
  return handleResponse<Order[]>(res);
}

export async function apiGetOrder(orderId: string): Promise<Order> {
  const res = await request(`/orders/${encodeURIComponent(orderId)}`);
  return handleResponse<Order>(res);
}

// ---- Coupons ----
export interface CouponValidateResponse {
  code: string;
  type: string;
  value_minor_units: number;
  min_order_amount_minor_units?: number;
  max_discount_minor_units?: number;
  discount_minor_units: number;
}

export async function apiValidateCoupon(code: string): Promise<CouponValidateResponse> {
  const res = await request("/coupons/validate", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
  return handleResponse<CouponValidateResponse>(res);
}

// ---- Addresses ----
export async function apiListAddresses(): Promise<Address[]> {
  const res = await request("/addresses/");
  return handleResponse<Address[]>(res);
}

export async function apiCreateAddress(payload: Omit<Address, "id" | "user_id" | "created_at" | "updated_at">): Promise<Address> {
  const res = await request("/addresses/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return handleResponse<Address>(res);
}

export async function apiUpdateAddress(
  addressId: string,
  payload: Partial<Omit<Address, "id" | "user_id" | "created_at" | "updated_at">>,
): Promise<Address> {
  const res = await request(`/addresses/${encodeURIComponent(addressId)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  return handleResponse<Address>(res);
}

export async function apiDeleteAddress(addressId: string): Promise<void> {
  const res = await request(`/addresses/${encodeURIComponent(addressId)}`, {
    method: "DELETE",
  });
  return handleResponse<void>(res);
}

export async function apiSetDefaultAddress(addressId: string): Promise<Address> {
  const res = await request(`/addresses/${encodeURIComponent(addressId)}/default`, {
    method: "POST",
  });
  return handleResponse<Address>(res);
}

// ---- Reviews ----
export interface Review {
  id: string;
  product_id: string;
  user_id: string;
  rating: number;
  title?: string;
  body?: string;
  status: string;
  created_at: string;
}

export interface ReviewCreate {
  product_id: string;
  rating: number;
  title?: string;
  body?: string;
}

export async function apiListProductReviews(
  productId: string,
  params?: { skip?: number; limit?: number },
): Promise<Review[]> {
  const qs = new URLSearchParams();
  if (params?.skip) qs.set("skip", String(params.skip));
  if (params?.limit) qs.set("limit", String(params.limit));
  const res = await request(`/reviews/products/${encodeURIComponent(productId)}?${qs.toString()}`);
  return handleResponse<Review[]>(res);
}

export async function apiCreateReview(payload: ReviewCreate): Promise<Review> {
  const res = await request("/reviews/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return handleResponse<Review>(res);
}

// ---- Tracking (public) ----
export async function apiTrackOrder(orderNumber: string, email: string): Promise<Order> {
  const qs = new URLSearchParams({ email });
  const res = await request(`/tracking/${encodeURIComponent(orderNumber)}?${qs.toString()}`);
  return handleResponse<Order>(res);
}

// ---- Auth helpers ----
export function isAuthenticated(): boolean {
  return !!getAccessToken();
}

export function signOut(): void {
  clearTokens();
}

export { API_BASE };
