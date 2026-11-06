export type CategoryId = "tech" | "style" | "home" | "beauty" | "accessories";

export interface Category {
  id: CategoryId;
  name: string;
  shortName: string;
  description: string;
  image: string;
}

export interface Variant {
  id: string;
  label: string;
  price: number;
  stock: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  brand: string;
  category: CategoryId;
  price: number;
  compareAt?: number;
  rating: number;
  reviewCount: number;
  images: string[];
  description: string;
  details: string[];
  specs: Record<string, string>;
  variants: Variant[];
  badge?: "Bestseller" | "New" | "Editor's pick" | "Limited";
  isNew?: boolean;
}

export interface CartItem {
  productId: string;
  variantId: string;
  quantity: number;
}

export interface CartLine extends CartItem {
  product: Product;
  variant: Variant;
  lineTotal: number;
}

export interface Address {
  fullName: string;
  phone: string;
  email: string;
  line1: string;
  line2?: string;
  city: string;
  province: string;
  postalCode: string;
  country: string;
}

export type PaymentMethod = "card" | "cod" | "wallet" | "bank";

export interface OrderItem {
  productId: string;
  variantId: string;
  productName: string;
  variantName: string;
  image: string;
  unitPrice: number;
  quantity: number;
}

export type OrderStatus =
  | "Processing"
  | "Packed"
  | "Shipped"
  | "Delivered"
  | "Cancelled";

export interface Order {
  id: string;
  number: string;
  createdAt: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentLabel: string;
  status: OrderStatus;
  address: Address;
  courier?: string;
  trackingNumber?: string;
  estimatedDelivery: string;
  email: string;
}

export interface CustomerUser {
  name: string;
  email: string;
  phone?: string;
  joined?: string;
}

export interface ToastMessage {
  id: number;
  title: string;
  description?: string;
  tone?: "success" | "info" | "error";
}
