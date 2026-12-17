// Local, client-side store for the Vercel deployment.
// The Muse version used @hatch/space-sdk server actions + SQLite.
// Here cart, wishlist, profile, orders and messages live in localStorage,
// so they persist in the visitor's own browser. They are NOT shared across
// devices or browsers, and the shop owner cannot see them server-side.
// The public API intentionally mirrors the old server actions so App.tsx
// needs no other changes.
import {
  PRODUCTS,
  productById,
  PROMO_CODE,
  PROMO_RATE,
  FREE_SHIPPING_THRESHOLD,
  SHIPPING_FEE,
} from "./catalog";
import type { CartItem, Order, Profile, Store } from "./types";

const KEY = "spt-store-v1";

interface Persisted {
  cart: CartItem[];
  wishlist: string[];
  profile: Profile;
  orders: Order[];
  messages: unknown[];
}

function emptyProfile(): Profile {
  return { name: "", email: "", phone: "", address: "", city: "", postal: "" };
}

function load(): Persisted {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Persisted>;
      return {
        cart: (parsed.cart ?? []).filter((r) => productById.has(r.productId)),
        wishlist: (parsed.wishlist ?? []).filter((id) => productById.has(id)),
        profile: { ...emptyProfile(), ...(parsed.profile ?? {}) },
        orders: parsed.orders ?? [],
        messages: parsed.messages ?? [],
      };
    }
  } catch {
    // corrupted storage: start fresh
  }
  return { cart: [], wishlist: [], profile: emptyProfile(), orders: [], messages: [] };
}

function save(state: Persisted) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // storage full / unavailable: keep in-memory behaviour only
  }
}

function totalsFor(cart: { productId: string; qty: number }[], promoCode: string) {
  const subtotal = cart.reduce((sum, item) => {
    const product = productById.get(item.productId);
    return sum + (product ? product.price * item.qty : 0);
  }, 0);
  const discount =
    promoCode.trim().toUpperCase() === PROMO_CODE ? Math.round(subtotal * PROMO_RATE) : 0;
  const shipping =
    subtotal === 0 || subtotal - discount >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  return { subtotal, discount, shipping, total: subtotal - discount + shipping };
}

function nextCartId(cart: CartItem[]) {
  return cart.reduce((m, i) => Math.max(m, i.id), 0) + 1;
}

export const api = {
  async getStore(): Promise<Store> {
    const s = load();
    return { products: PRODUCTS, cart: s.cart, wishlist: s.wishlist, profile: s.profile, orders: s.orders };
  },

  async addToCart(args: { productId: string; size: string; color: string; qty?: number }): Promise<{ cart: CartItem[] }> {
    if (!productById.has(args.productId)) throw new Error("Produk itu sudah tidak tersedia.");
    const s = load();
    const qty = args.qty ?? 1;
    const match = s.cart.find((r) => r.productId === args.productId && r.size === args.size && r.color === args.color);
    if (match) match.qty = Math.min(99, match.qty + qty);
    else s.cart.push({ id: nextCartId(s.cart), productId: args.productId, size: args.size, color: args.color, qty });
    save(s);
    return { cart: s.cart };
  },

  async updateCartItem(args: { id: number; qty: number }): Promise<{ cart: CartItem[] }> {
    const s = load();
    if (args.qty === 0) s.cart = s.cart.filter((r) => r.id !== args.id);
    else {
      const row = s.cart.find((r) => r.id === args.id);
      if (row) row.qty = args.qty;
    }
    save(s);
    return { cart: s.cart };
  },

  async toggleWishlist(args: { productId: string }): Promise<{ wishlist: string[]; added: boolean }> {
    if (!productById.has(args.productId)) throw new Error("Produk itu sudah tidak tersedia.");
    const s = load();
    let added: boolean;
    if (s.wishlist.includes(args.productId)) {
      s.wishlist = s.wishlist.filter((id) => id !== args.productId);
      added = false;
    } else {
      s.wishlist.push(args.productId);
      added = true;
    }
    save(s);
    return { wishlist: s.wishlist, added };
  },

  async checkout(args: {
    name: string; email: string; phone: string; address: string; city: string; postal: string;
    paymentMethod: string; promoCode?: string;
  }): Promise<{ order: Order }> {
    const s = load();
    if (s.cart.length === 0) throw new Error("Keranjangmu masih kosong — tambahkan sesuatu yang cantik dulu ya!");
    if (!args.name.trim()) throw new Error("Masukkan nama lengkapmu ya.");
    if (!args.email.includes("@")) throw new Error("Masukkan alamat email yang valid ya.");
    if (args.phone.trim().length < 6) throw new Error("Masukkan nomor teleponmu ya.");
    if (!args.address.trim()) throw new Error("Masukkan alamat jalanmu ya.");
    if (!args.city.trim()) throw new Error("Masukkan kotamu ya.");
    if (args.postal.trim().length < 3) throw new Error("Masukkan kode posmu ya.");
    const totals = totalsFor(s.cart, args.promoCode ?? "");
    const code = `SPT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const order: Order = {
      code,
      name: args.name, email: args.email, phone: args.phone, address: args.address,
      city: args.city, postal: args.postal, paymentMethod: args.paymentMethod,
      subtotal: totals.subtotal, discount: totals.discount, shipping: totals.shipping, total: totals.total,
      createdAt: new Date().toISOString(),
      items: s.cart.map((item) => {
        const p = productById.get(item.productId);
        return { productId: item.productId, productName: p?.name ?? item.productId, size: item.size, color: item.color, qty: item.qty, unitPrice: p?.price ?? 0 };
      }),
    };
    s.orders = [order, ...s.orders];
    s.cart = [];
    save(s);
    return { order };
  },

  async trackOrder(args: { code: string; email: string }): Promise<{ order: Order | null }> {
    const s = load();
    const found = s.orders.find(
      (o) => o.code.toUpperCase() === args.code.trim().toUpperCase() && o.email.toLowerCase() === args.email.trim().toLowerCase(),
    );
    return { order: found ?? null };
  },

  async saveProfile(args: Profile): Promise<{ profile: Profile }> {
    const s = load();
    s.profile = args;
    save(s);
    return { profile: s.profile };
  },

  async sendMessage(args: { name: string; email: string; subject: string; body: string }): Promise<{ ok: boolean }> {
    const s = load();
    s.messages.push({ kind: "contact", ...args, at: new Date().toISOString() });
    save(s);
    return { ok: true };
  },

  async subscribeNewsletter(args: { email: string }): Promise<{ ok: boolean }> {
    const s = load();
    s.messages.push({ kind: "newsletter", email: args.email, at: new Date().toISOString() });
    save(s);
    return { ok: true };
  },
};
