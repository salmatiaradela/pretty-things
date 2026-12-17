import type { Product } from "./catalog";

export type { Product };

export type OrderStatus = "diproses" | "dikemas" | "dikirim" | "selesai" | "dibatalkan";

export interface CartItem {
  id: number;
  productId: string;
  size: string;
  color: string;
  qty: number;
}

export interface Profile {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postal: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  size: string;
  color: string;
  qty: number;
  unitPrice: number;
}

export interface Order {
  code: string;
  status: OrderStatus;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postal: string;
  paymentMethod: string;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  createdAt: string;
  items: OrderItem[];
}

export interface StoreSettings {
  promoCode: string;
  promoRatePercent: number;
  freeShippingThreshold: number;
  shippingFee: number;
  announcement: string;
}

export interface Store {
  products: Product[];
  cart: CartItem[];
  wishlist: string[];
  profile: Profile;
  orders: Order[];
  settings: StoreSettings;
}

/** Produk katalog yang sudah digabung dengan suntingan admin (termasuk yang disembunyikan). */
export type StoreProduct = Product & { active: boolean };

export interface AdminProduct extends StoreProduct {
  isCustom: boolean;
  isEdited: boolean;
}

export interface Customer {
  name: string;
  email: string;
  phone: string;
  city: string;
  orders: number;
  totalSpent: number;
  lastOrderAt: string;
}

export interface AdminMessage {
  id: number;
  kind: string;
  name: string;
  email: string;
  subject: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

export interface DashboardStats {
  revenue: number;
  orders: number;
  pendingOrders: number;
  customers: number;
  activeProducts: number;
  totalProducts: number;
  unreadMessages: number;
  newsletterSubscribers: number;
  itemsSold: number;
}

export interface Dashboard {
  username: string;
  stats: DashboardStats;
  orders: Order[];
  products: AdminProduct[];
  customers: Customer[];
  messages: AdminMessage[];
  settings: StoreSettings;
}
