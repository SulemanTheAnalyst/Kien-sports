export interface Product {
  id: string;
  name: string;
  slug: string;
  category: 'sport' | 'lifestyle';
  subcategory: string;
  collection: string;
  price: number;
  compareAtPrice?: number;
  colors: ProductColor[];
  sizes?: string[];
  images: string[];
  /** Product videos (played inline in the gallery; never used on product cards). */
  videos?: ProductVideo[];
  description: string;
  shortDescription: string;
  features: ProductFeature[];
  materials: string[];
  dimensions: string;
  weight: string;
  capacity?: string;
  sku: string;
  tags: string[];
  isFeatured: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  inStock: boolean;
  /** Server-resolved purchasable variants (source of truth for cart adds). */
  variants?: ProductVariant[];
}

export interface ProductVariant {
  id: string;
  sku: string;
  colorName: string;
  colorHex: string;
  size: string | null;
  price: number;
  availableQty: number;
}

export interface ProductVideo {
  url: string;
  width?: number | null;
  height?: number | null;
  durationSeconds?: number | null;
}

export interface ProductColor {
  name: string;
  hex: string;
  images: string[];
}

export interface ProductFeature {
  title: string;
  description: string;
  icon?: string;
}

export interface Category {
  name: string;
  slug: string;
  world: 'sport' | 'lifestyle';
  hasProducts: boolean;
  description: string;
}

export interface Collection {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  productCount: number;
}

export interface Paginated<T> {
  data: T[];
  page: number;
  limit: number;
  total: number;
}

// ---- Cart (server-resolved; prices always come from the backend) ----

export interface CartItem {
  id: string;
  variantId: string;
  sku: string;
  productId: string;
  name: string;
  slug: string;
  color: string;
  size: string | null;
  quantity: number;
  unitPrice: number;
  image: string | null;
}

export interface Cart {
  id: string;
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  shipping: number;
  total: number;
}

// ---- Auth & account ----

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  emailVerified: boolean;
  roles: string[];
}

export interface Address {
  id: string;
  label: string;
  firstName: string;
  lastName: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  isDefault: boolean;
}

export interface OrderItem {
  name: string;
  slug: string;
  sku: string;
  color: string;
  size: string | null;
  quantity: number;
  price: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  email: string;
  status: string;
  paymentStatus: string;
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  shippingAddress: Record<string, unknown>;
  placedAt: string | null;
  createdAt: string;
  items: OrderItem[];
  payments: { method: string; status: string; provider: string }[];
  shipment: {
    carrier: string | null;
    trackingNumber: string | null;
    status: string;
    shippedAt: string | null;
    deliveredAt: string | null;
  } | null;
}

export interface WishlistItem {
  productId: string;
  name: string;
  slug: string;
  price: number;
  color: string;
  image: string | null;
  inStock: boolean;
}

export interface Review {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  authorName?: string | null;
  isVerifiedPurchase?: boolean;
  createdAt?: string;
}

export interface ReviewSummary {
  reviews: Review[];
  averageRating: number;
  count: number;
}

export interface NavItem {
  label: string;
  href: string;
  children?: NavItem[];
}
