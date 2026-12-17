// Local, client-side store for the Vercel deployment.
// The Muse version used @hatch/space-sdk server actions + SQLite.
// Here cart, wishlist, profile, orders, messages, product edits and store
// settings live in localStorage, so they persist in the visitor's own
// browser. They are NOT shared across devices or browsers, and the shop
// owner cannot see them server-side.
// The public API intentionally mirrors the old server actions so App.tsx
// needs no other changes, and the admin API mirrors the artifact's admin
// actions (adminStatus, adminSetup, adminLogin, adminDashboard, ...).
import {
  PRODUCTS,
  PROMO_CODE,
  PROMO_RATE,
  FREE_SHIPPING_THRESHOLD,
  SHIPPING_FEE,
} from "./catalog";
import type {
  AdminMessage,
  AdminProduct,
  CartItem,
  Customer,
  Dashboard,
  Order,
  OrderStatus,
  Profile,
  Store,
  StoreProduct,
  StoreSettings,
} from "./types";

const KEY = "spt-store-v1";
const ADMIN_KEY = "spt-admin-v1";
const TOKEN_KEY = "spt-admin-token";

const DEFAULT_ANNOUNCEMENT =
  "Selamat datang di toko kecil kami! Nikmati DISKON 10% untuk pembelian pertamamu ♡";

const ORDER_STATUSES: OrderStatus[] = ["diproses", "dikemas", "dikirim", "selesai", "dibatalkan"];

const IMAGE_KEYS = [
  "tops-1", "tops-2", "tops-3", "tops-4", "tops-5",
  "bottoms-1", "bottoms-2", "bottoms-3", "bottoms-4", "bottoms-5",
  "accessories-1", "accessories-2", "accessories-3", "accessories-4", "accessories-5",
  "footwear-1", "footwear-2", "footwear-3", "footwear-4", "footwear-5",
] as const;

function emptyProfile(): Profile {
  return { name: "", email: "", phone: "", address: "", city: "", postal: "" };
}

function defaultSettings(): StoreSettings {
  return {
    promoCode: PROMO_CODE,
    promoRatePercent: Math.round(PROMO_RATE * 100),
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    shippingFee: SHIPPING_FEE,
    announcement: DEFAULT_ANNOUNCEMENT,
  };
}

interface Persisted {
  cart: CartItem[];
  wishlist: string[];
  profile: Profile;
  orders: Order[];
  messages: AdminMessage[];
  settings: StoreSettings;
  productOverrides: Record<string, StoreProduct>;
}

interface AdminAccount {
  username: string;
  passwordHash: string;
  salt: string;
  failedAttempts: number;
  lockedUntil: number | null;
  sessionTokenHash: string | null;
  sessionExpiresAt: number | null;
}

function emptyStore(): Persisted {
  return {
    cart: [],
    wishlist: [],
    profile: emptyProfile(),
    orders: [],
    messages: [],
    settings: defaultSettings(),
    productOverrides: {},
  };
}

function load(): Persisted {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Persisted>;
      const s = { ...emptyStore(), ...parsed };
      s.profile = { ...emptyProfile(), ...(parsed.profile ?? {}) };
      s.settings = { ...defaultSettings(), ...(parsed.settings ?? {}) };
      s.messages = (parsed.messages ?? []).map((m, i) => ({
        id: typeof m.id === "number" ? m.id : i + 1,
        kind: m.kind ?? "contact",
        name: m.name ?? "",
        email: m.email ?? "",
        subject: m.subject ?? "",
        body: m.body ?? "",
        isRead: Boolean(m.isRead),
        createdAt: m.createdAt ?? new Date().toISOString(),
      }));
      s.orders = (parsed.orders ?? []).map((o) => ({
        ...o,
        status: ORDER_STATUSES.includes(o.status) ? o.status : "diproses",
      }));
      s.productOverrides = parsed.productOverrides ?? {};
      return s;
    }
  } catch {
    // corrupted storage: start fresh
  }
  return emptyStore();
}

function save(state: Persisted) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // storage full / unavailable: keep in-memory behaviour only
  }
}

/** Katalog bawaan digabung dengan suntingan admin (termasuk produk baru buatan admin). */
function allProducts(state: Persisted): StoreProduct[] {
  const overrides = state.productOverrides;
  const catalogIds = new Set(PRODUCTS.map((p) => p.id));
  const merged = PRODUCTS.map((p) => overrides[p.id] ?? { ...p, active: true });
  const custom = Object.values(overrides).filter((p) => !catalogIds.has(p.id));
  return [...merged, ...custom];
}

function totalsFor(
  cart: { productId: string; qty: number }[],
  promoCode: string,
  settings: StoreSettings,
  byId: Map<string, StoreProduct>,
) {
  const subtotal = cart.reduce((sum, item) => {
    const product = byId.get(item.productId);
    return sum + (product ? product.price * item.qty : 0);
  }, 0);
  const promoValid =
    settings.promoCode.trim() !== "" &&
    promoCode.trim().toUpperCase() === settings.promoCode.trim().toUpperCase();
  const discount = promoValid ? Math.round((subtotal * settings.promoRatePercent) / 100) : 0;
  const shipping =
    subtotal === 0 || subtotal - discount >= settings.freeShippingThreshold
      ? 0
      : settings.shippingFee;
  return { subtotal, discount, shipping, total: subtotal - discount + shipping };
}

function nextCartId(cart: CartItem[]) {
  return cart.reduce((m, i) => Math.max(m, i.id), 0) + 1;
}

function nextMessageId(messages: AdminMessage[]) {
  return messages.reduce((m, i) => Math.max(m, i.id), 0) + 1;
}

/* ------------------------------ Autentikasi admin ---------------------------- */

function bytesToHex(bytes: Uint8Array): string {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function randomHex(byteCount: number): string {
  return bytesToHex(crypto.getRandomValues(new Uint8Array(byteCount)));
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return bytesToHex(new Uint8Array(digest));
}

async function hashPassword(password: string, saltHex: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: hexToBytes(saltHex), iterations: 120_000, hash: "SHA-256" },
    key,
    256,
  );
  return bytesToHex(new Uint8Array(bits));
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Hash SHA-256 dari kode penyiapan admin sekali pakai — kode yang sama dengan
 * yang dipakai di versi Muse, jadi Salma cukup memakai satu kode yang sudah
 * ia terima di chat. Kode aslinya tidak pernah ditulis di file ini.
 */
const ADMIN_SETUP_CODE_HASH =
  "93d961b04b36e372fdbd025b35ead539601374d61875006e748527e0922c39f2";

const SESSION_DAYS = 7;

function loadAdmin(): AdminAccount | null {
  try {
    const raw = localStorage.getItem(ADMIN_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AdminAccount;
    if (typeof parsed.username !== "string" || typeof parsed.passwordHash !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveAdmin(account: AdminAccount | null) {
  try {
    if (account) localStorage.setItem(ADMIN_KEY, JSON.stringify(account));
    else localStorage.removeItem(ADMIN_KEY);
  } catch {
    // penyimpanan tidak tersedia
  }
}

function readToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? "";
  } catch {
    return "";
  }
}

function storeToken(token: string) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // penyimpanan tidak tersedia; sesi hanya bertahan selama halaman terbuka
  }
}

async function createSession(account: AdminAccount): Promise<string> {
  const token = randomHex(32);
  account.sessionTokenHash = await sha256Hex(token);
  account.sessionExpiresAt = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  saveAdmin(account);
  storeToken(token);
  return token;
}

async function requireAdmin(token: string): Promise<AdminAccount> {
  if (!token) throw new Error("Sesi admin berakhir. Silakan masuk lagi ya.");
  const account = loadAdmin();
  if (!account) throw new Error("Akun admin belum dibuat.");
  if (!account.sessionTokenHash || !account.sessionExpiresAt || account.sessionExpiresAt <= Date.now()) {
    throw new Error("Sesi admin berakhir. Silakan masuk lagi ya.");
  }
  if (!timingSafeEqual(await sha256Hex(token), account.sessionTokenHash)) {
    throw new Error("Sesi admin berakhir. Silakan masuk lagi ya.");
  }
  return account;
}

function validUsername(username: string): string | null {
  if (username.length < 3) return "Nama pengguna minimal 3 karakter ya.";
  if (username.length > 40) return "Nama pengguna maksimal 40 karakter ya.";
  if (!/^[a-zA-Z0-9._-]+$/.test(username))
    return "Nama pengguna hanya boleh huruf, angka, titik, garis bawah, dan strip.";
  return null;
}

/* ---------------------------------- API toko --------------------------------- */

export const api = {
  async getStore(): Promise<Store> {
    const s = load();
    const products = allProducts(s).filter((p) => p.active);
    return {
      products,
      cart: s.cart.filter((r) => products.some((p) => p.id === r.productId)),
      wishlist: s.wishlist.filter((id) => products.some((p) => p.id === id)),
      profile: s.profile,
      orders: s.orders,
      settings: s.settings,
    };
  },

  async addToCart(args: { productId: string; size: string; color: string; qty?: number }): Promise<{ cart: CartItem[] }> {
    const s = load();
    const product = allProducts(s).find((p) => p.id === args.productId);
    if (!product || !product.active) throw new Error("Produk itu sudah tidak tersedia.");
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
    const s = load();
    const product = allProducts(s).find((p) => p.id === args.productId);
    if (!product || !product.active) throw new Error("Produk itu sudah tidak tersedia.");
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
    const products = allProducts(s);
    const byId = new Map(products.map((p) => [p.id, p]));
    const unavailable = s.cart.filter((item) => !byId.get(item.productId)?.active);
    if (unavailable.length > 0) {
      throw new Error("Ada produk di keranjangmu yang sudah tidak tersedia. Hapus dulu produk itu ya.");
    }
    const totals = totalsFor(s.cart, args.promoCode ?? "", s.settings, byId);
    const code = `SPT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const order: Order = {
      code,
      status: "diproses",
      name: args.name, email: args.email, phone: args.phone, address: args.address,
      city: args.city, postal: args.postal, paymentMethod: args.paymentMethod,
      subtotal: totals.subtotal, discount: totals.discount, shipping: totals.shipping, total: totals.total,
      createdAt: new Date().toISOString(),
      items: s.cart.map((item) => {
        const p = byId.get(item.productId);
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
    s.messages.push({
      id: nextMessageId(s.messages),
      kind: "contact",
      name: args.name,
      email: args.email,
      subject: args.subject,
      body: args.body,
      isRead: false,
      createdAt: new Date().toISOString(),
    });
    save(s);
    return { ok: true };
  },

  async subscribeNewsletter(args: { email: string }): Promise<{ ok: boolean }> {
    const s = load();
    s.messages.push({
      id: nextMessageId(s.messages),
      kind: "newsletter",
      name: "",
      email: args.email,
      subject: "",
      body: "",
      isRead: true,
      createdAt: new Date().toISOString(),
    });
    save(s);
    return { ok: true };
  },

  /* --------------------------------- Admin --------------------------------- */

  async adminStatus(args: { token: string }): Promise<{ configured: boolean; authenticated: boolean; username: string }> {
    const account = loadAdmin();
    if (!account) return { configured: false, authenticated: false, username: "" };
    let authenticated = false;
    if (args.token && account.sessionTokenHash && account.sessionExpiresAt && account.sessionExpiresAt > Date.now()) {
      authenticated = timingSafeEqual(await sha256Hex(args.token), account.sessionTokenHash);
    }
    return { configured: true, authenticated, username: authenticated ? account.username : "" };
  },

  async adminSetup(args: { setupCode: string; username: string; password: string }): Promise<{ token: string; username: string }> {
    const codeHash = await sha256Hex(args.setupCode.trim().toUpperCase());
    if (!timingSafeEqual(codeHash, ADMIN_SETUP_CODE_HASH)) {
      throw new Error("Kode penyiapannya salah. Periksa lagi kode dari Muse ya.");
    }
    if (loadAdmin()) throw new Error("Akun admin sudah dibuat. Silakan masuk dengan akun tersebut ya.");
    const usernameError = validUsername(args.username.trim());
    if (usernameError) throw new Error(usernameError);
    if (args.password.length < 8) throw new Error("Kata sandi minimal 8 karakter ya.");
    const salt = randomHex(16);
    const account: AdminAccount = {
      username: args.username.trim(),
      passwordHash: await hashPassword(args.password, salt),
      salt,
      failedAttempts: 0,
      lockedUntil: null,
      sessionTokenHash: null,
      sessionExpiresAt: null,
    };
    saveAdmin(account);
    const token = await createSession(account);
    return { token, username: account.username };
  },

  async adminLogin(args: { username: string; password: string }): Promise<{ token: string; username: string }> {
    const account = loadAdmin();
    if (!account) throw new Error("Akun admin belum dibuat. Buat dulu akun adminmu ya.");
    if (account.lockedUntil && account.lockedUntil > Date.now()) {
      const minutes = Math.max(1, Math.ceil((account.lockedUntil - Date.now()) / 60_000));
      throw new Error(`Terlalu banyak percobaan masuk. Coba lagi dalam ${minutes} menit ya.`);
    }
    const candidate = await hashPassword(args.password, account.salt);
    const ok =
      args.username.trim().toLowerCase() === account.username.toLowerCase() &&
      timingSafeEqual(candidate, account.passwordHash);
    if (!ok) {
      const attempts = account.failedAttempts + 1;
      if (attempts >= 5) {
        account.failedAttempts = 0;
        account.lockedUntil = Date.now() + 5 * 60_000;
      } else {
        account.failedAttempts = attempts;
      }
      saveAdmin(account);
      throw new Error("Nama pengguna atau kata sandi salah. Periksa lagi ya.");
    }
    account.failedAttempts = 0;
    account.lockedUntil = null;
    const token = await createSession(account);
    return { token, username: account.username };
  },

  async adminLogout(args: { token: string }): Promise<{ ok: boolean }> {
    const account = loadAdmin();
    if (account && args.token) {
      const hash = await sha256Hex(args.token);
      if (account.sessionTokenHash && timingSafeEqual(hash, account.sessionTokenHash)) {
        account.sessionTokenHash = null;
        account.sessionExpiresAt = null;
        saveAdmin(account);
      }
    }
    storeToken("");
    return { ok: true };
  },

  async adminChangePassword(args: { token: string; currentPassword: string; newPassword: string }): Promise<{ token: string }> {
    const account = await requireAdmin(args.token);
    const candidate = await hashPassword(args.currentPassword, account.salt);
    if (!timingSafeEqual(candidate, account.passwordHash)) {
      throw new Error("Kata sandi saat ini salah. Periksa lagi ya.");
    }
    if (args.newPassword.length < 8) throw new Error("Kata sandi baru minimal 8 karakter ya.");
    const salt = randomHex(16);
    account.passwordHash = await hashPassword(args.newPassword, salt);
    account.salt = salt;
    account.failedAttempts = 0;
    account.lockedUntil = null;
    const token = await createSession(account);
    return { token };
  },

  async adminDashboard(args: { token: string }): Promise<Dashboard> {
    const account = await requireAdmin(args.token);
    const s = load();
    const products = allProducts(s);
    const catalogIds = new Set(PRODUCTS.map((p) => p.id));
    const overrideIds = new Set(Object.keys(s.productOverrides));
    const orders = s.orders;
    const messageRows = [...s.messages].sort((a, b) => b.id - a.id);

    const liveOrders = orders.filter((o) => o.status !== "dibatalkan");
    const customerMap = new Map<string, Customer>();
    for (const order of orders) {
      const key = order.email.toLowerCase();
      const existing = customerMap.get(key);
      if (existing) {
        existing.orders += 1;
        if (order.status !== "dibatalkan") existing.totalSpent += order.total;
      } else {
        customerMap.set(key, {
          name: order.name,
          email: order.email,
          phone: order.phone,
          city: order.city,
          orders: 1,
          totalSpent: order.status === "dibatalkan" ? 0 : order.total,
          lastOrderAt: order.createdAt,
        });
      }
    }
    const customers = [...customerMap.values()].sort((a, b) => b.totalSpent - a.totalSpent);
    const newsletterEmails = new Set(
      messageRows.filter((m) => m.kind === "newsletter").map((m) => m.email.toLowerCase()),
    );

    return {
      username: account.username,
      stats: {
        revenue: liveOrders.reduce((sum, o) => sum + o.total, 0),
        orders: orders.length,
        pendingOrders: orders.filter((o) => o.status === "diproses").length,
        customers: customers.length,
        activeProducts: products.filter((p) => p.active).length,
        totalProducts: products.length,
        unreadMessages: messageRows.filter((m) => m.kind === "contact" && !m.isRead).length,
        newsletterSubscribers: newsletterEmails.size,
        itemsSold: liveOrders.reduce(
          (sum, o) => sum + o.items.reduce((s2, i) => s2 + i.qty, 0),
          0,
        ),
      },
      orders,
      products: products.map((p) => ({
        ...p,
        isCustom: !catalogIds.has(p.id),
        isEdited: overrideIds.has(p.id),
      })),
      customers,
      messages: messageRows,
      settings: s.settings,
    };
  },

  async adminUpdateOrderStatus(args: { token: string; code: string; status: OrderStatus }): Promise<{ order: Order }> {
    await requireAdmin(args.token);
    if (!ORDER_STATUSES.includes(args.status)) throw new Error("Status pesanan tidak dikenal.");
    const s = load();
    const order = s.orders.find((o) => o.code === args.code);
    if (!order) throw new Error("Pesanan itu tidak ditemukan.");
    order.status = args.status;
    save(s);
    return { order };
  },

  async adminSaveProduct(args: {
    token: string;
    id: string;
    name: string;
    category: "tops" | "bottoms" | "accessories" | "footwear";
    subcategory: string;
    price: number;
    compareAt: number | null;
    description: string;
    details: string[];
    colors: { name: string; hex: string }[];
    sizes: string[];
    isNew: boolean;
    isBestSeller: boolean;
    active: boolean;
    image: string;
  }): Promise<{ product: AdminProduct }> {
    await requireAdmin(args.token);
    const s = load();
    const products = allProducts(s);
    const existing = args.id ? products.find((p) => p.id === args.id) : undefined;
    if (args.id && !existing) throw new Error("Produk itu tidak ditemukan.");
    if (!args.name.trim()) throw new Error("Kasih nama produknya ya.");
    if (!args.subcategory.trim()) throw new Error("Isi subkategorinya ya, misalnya Blus atau Tas.");
    if (!args.colors.length) throw new Error("Tambahkan minimal satu warna ya.");
    if (!args.sizes.length) throw new Error("Tambahkan minimal satu ukuran ya.");
    if (!(IMAGE_KEYS as readonly string[]).includes(args.image)) {
      throw new Error("Pilih foto produk dari katalog yang tersedia ya.");
    }

    let id = args.id;
    if (!id) {
      const base =
        args.name
          .toLowerCase()
          .normalize("NFD")
          .replace(/[̀-ͯ]/g, "")
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .slice(0, 50) || "produk-baru";
      id = base;
      let suffix = 2;
      const taken = new Set(products.map((p) => p.id));
      while (taken.has(id)) {
        id = `${base}-${suffix}`;
        suffix += 1;
      }
    }

    const product: StoreProduct = {
      id,
      name: args.name.trim(),
      category: args.category,
      subcategory: args.subcategory.trim(),
      price: args.price,
      compareAt: args.compareAt && args.compareAt > args.price ? args.compareAt : null,
      rating: existing?.rating ?? 0,
      reviews: existing?.reviews ?? 0,
      colors: args.colors,
      sizes: args.sizes,
      isNew: args.isNew,
      isBestSeller: args.isBestSeller,
      description: args.description,
      details: args.details,
      image: args.image,
      active: args.active,
    };
    s.productOverrides[id] = product;
    save(s);
    return {
      product: {
        ...product,
        isCustom: !PRODUCTS.some((p) => p.id === id),
        isEdited: true,
      },
    };
  },

  async adminDeleteProduct(args: { token: string; productId: string }): Promise<{ ok: boolean }> {
    await requireAdmin(args.token);
    const s = load();
    const products = allProducts(s);
    const product = products.find((p) => p.id === args.productId);
    if (!product) throw new Error("Produk itu tidak ditemukan.");
    const isCustom = !PRODUCTS.some((p) => p.id === args.productId);
    if (isCustom) {
      delete s.productOverrides[args.productId];
    } else {
      s.productOverrides[args.productId] = { ...product, active: false };
    }
    save(s);
    return { ok: true };
  },

  async adminRestoreProduct(args: { token: string; productId: string }): Promise<{ ok: boolean }> {
    await requireAdmin(args.token);
    if (!PRODUCTS.some((p) => p.id === args.productId)) {
      throw new Error("Hanya produk bawaan katalog yang bisa dipulihkan.");
    }
    const s = load();
    delete s.productOverrides[args.productId];
    save(s);
    return { ok: true };
  },

  async adminSaveSettings(args: {
    token: string;
    promoCode: string;
    promoRatePercent: number;
    freeShippingThreshold: number;
    shippingFee: number;
    announcement: string;
  }): Promise<{ settings: StoreSettings }> {
    await requireAdmin(args.token);
    if (args.promoRatePercent < 0 || args.promoRatePercent > 90) {
      throw new Error("Diskon promo harus antara 0 sampai 90 persen ya.");
    }
    const s = load();
    s.settings = {
      promoCode: args.promoCode.trim().toUpperCase(),
      promoRatePercent: args.promoRatePercent,
      freeShippingThreshold: args.freeShippingThreshold,
      shippingFee: args.shippingFee,
      announcement: args.announcement.trim(),
    };
    save(s);
    return { settings: s.settings };
  },

  async adminMarkMessageRead(args: { token: string; id: number; isRead: boolean }): Promise<{ ok: boolean }> {
    await requireAdmin(args.token);
    const s = load();
    const message = s.messages.find((m) => m.id === args.id);
    if (message) message.isRead = args.isRead;
    save(s);
    return { ok: true };
  },

  async adminDeleteMessage(args: { token: string; id: number }): Promise<{ ok: boolean }> {
    await requireAdmin(args.token);
    const s = load();
    s.messages = s.messages.filter((m) => m.id !== args.id);
    save(s);
    return { ok: true };
  },
};
