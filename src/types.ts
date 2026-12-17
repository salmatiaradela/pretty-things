import type { Product } from "./catalog";

export type { Product };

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

export interface Store {
  products: Product[];
  cart: CartItem[];
  wishlist: string[];
  profile: Profile;
  orders: Order[];
}
