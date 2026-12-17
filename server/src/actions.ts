import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, desc, eq } from "drizzle-orm";
import * as schema from "./schema";
import {
PRODUCTS,
productById,
PROMO_CODE,
PROMO_RATE,
FREE_SHIPPING_THRESHOLD,
SHIPPING_FEE,
} from "./catalog";

const productSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string(),
  subcategory: z.string(),
  price: z.number(),
  compareAt: z.number().nullable(),
  rating: z.number(),
  reviews: z.number(),
  colors: z.array(z.object({ name: z.string(), hex: z.string() })),
  sizes: z.array(z.string()),
  isNew: z.boolean(),
  isBestSeller: z.boolean(),
  description: z.string(),
  details: z.array(z.string()),
  image: z.string(),
});

const cartItemSchema = z.object({
  id: z.number(),
  productId: z.string(),
  size: z.string(),
  color: z.string(),
  qty: z.number(),
});

const profileSchema = z.object({
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  address: z.string(),
  city: z.string(),
  postal: z.string(),
});

const orderSchema = z.object({
  code: z.string(),
  name: z.string(),
  email: z.string(),
  phone: z.string(),
  address: z.string(),
  city: z.string(),
  postal: z.string(),
  paymentMethod: z.string(),
  subtotal: z.number(),
  discount: z.number(),
  shipping: z.number(),
  total: z.number(),
  createdAt: z.string(),
  items: z.array(
    z.object({
      productId: z.string(),
      productName: z.string(),
      size: z.string(),
      color: z.string(),
      qty: z.number(),
      unitPrice: z.number(),
    }),
  ),
});

async function loadCart(ctx: Ctx) {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.cartItems).orderBy(asc(schema.cartItems.id));
  return rows
    .filter((r) => productById.has(r.productId))
    .map((r) => ({ id: r.id, productId: r.productId, size: r.size, color: r.color, qty: r.qty }));
}

async function loadWishlist(ctx: Ctx) {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.wishlistItems).orderBy(desc(schema.wishlistItems.id));
  return rows.filter((r) => productById.has(r.productId)).map((r) => r.productId);
}

async function loadProfile(ctx: Ctx) {
  const db = ctx.db<typeof schema>();
  const [row] = await db.select().from(schema.profile).where(eq(schema.profile.id, 1));
  return {
    name: row?.name ?? "",
    email: row?.email ?? "",
    phone: row?.phone ?? "",
    address: row?.address ?? "",
    city: row?.city ?? "",
    postal: row?.postal ?? "",
  };
}

async function loadOrders(ctx: Ctx) {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.orders).orderBy(desc(schema.orders.id));
  const items = await db.select().from(schema.orderItems).orderBy(asc(schema.orderItems.id));
  return rows.map((o) => ({
    code: o.code,
    name: o.name,
    email: o.email,
    phone: o.phone,
    address: o.address,
    city: o.city,
    postal: o.postal,
    paymentMethod: o.paymentMethod,
    subtotal: o.subtotal,
    discount: o.discount,
    shipping: o.shipping,
    total: o.total,
    createdAt: o.createdAt.toISOString(),
    items: items
      .filter((i) => i.orderId === o.id)
      .map((i) => ({
        productId: i.productId,
        productName: i.productName,
        size: i.size,
        color: i.color,
        qty: i.qty,
        unitPrice: i.unitPrice,
      })),
  }));
}

function totalsFor(cart: { productId: string; qty: number }[], promoCode: string) {
  const subtotal = cart.reduce((sum, item) => {
    const product = productById.get(item.productId);
    return sum + (product ? product.price * item.qty : 0);
  }, 0);
  const discount =
    promoCode.trim().toUpperCase() === PROMO_CODE ? Math.round(subtotal * PROMO_RATE) : 0;
  const shipping = subtotal === 0 || subtotal - discount >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;
  return { subtotal, discount, shipping, total: subtotal - discount + shipping };
}

export const Actions = {
  getStore: defineAction({
    description:
      "Loads the full store state: product catalog, cart, wishlist, saved profile and past orders.",
    request: z.object({}),
    response: z.object({
      products: z.array(productSchema),
      cart: z.array(cartItemSchema),
      wishlist: z.array(z.string()),
      profile: profileSchema,
      orders: z.array(orderSchema),
    }),
    async handler(ctx) {
      return {
        products: PRODUCTS,
        cart: await loadCart(ctx),
        wishlist: await loadWishlist(ctx),
        profile: await loadProfile(ctx),
        orders: await loadOrders(ctx),
      };
    },
  }),

  addToCart: defineAction({
    description: "Adds a product variant to the shopping cart, merging with an existing identical line.",
    request: z.object({
      productId: z.string().min(1),
      size: z.string().min(1).max(20),
      color: z.string().min(1).max(40),
      qty: z.number().int().min(1).max(99).default(1),
    }),
    response: z.object({ cart: z.array(cartItemSchema) }),
    async handler(ctx, args) {
      if (!productById.has(args.productId)) throw new Error("Produk itu sudah tidak tersedia.");
      const db = ctx.db<typeof schema>();
      const existing = await db.select().from(schema.cartItems);
      const match = existing.find(
        (r) => r.productId === args.productId && r.size === args.size && r.color === args.color,
      );
      if (match) {
        await db
          .update(schema.cartItems)
          .set({ qty: Math.min(99, match.qty + args.qty) })
          .where(eq(schema.cartItems.id, match.id));
      } else {
        await db.insert(schema.cartItems).values({
          productId: args.productId,
          size: args.size,
          color: args.color,
          qty: args.qty,
        });
      }
      ctx.invalidateQueries();
      return { cart: await loadCart(ctx) };
    },
  }),

  updateCartItem: defineAction({
    description: "Sets a cart line's quantity; quantity 0 removes the line.",
    request: z.object({ id: z.number().int(), qty: z.number().int().min(0).max(99) }),
    response: z.object({ cart: z.array(cartItemSchema) }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      if (args.qty === 0) {
        await db.delete(schema.cartItems).where(eq(schema.cartItems.id, args.id));
      } else {
        await db
          .update(schema.cartItems)
          .set({ qty: args.qty })
          .where(eq(schema.cartItems.id, args.id));
      }
      ctx.invalidateQueries();
      return { cart: await loadCart(ctx) };
    },
  }),

  toggleWishlist: defineAction({
    description: "Adds a product to the wishlist, or removes it if already wishlisted.",
    request: z.object({ productId: z.string().min(1) }),
    response: z.object({ wishlist: z.array(z.string()), added: z.boolean() }),
    async handler(ctx, args) {
      if (!productById.has(args.productId)) throw new Error("Produk itu sudah tidak tersedia.");
      const db = ctx.db<typeof schema>();
      const [existing] = await db
        .select()
        .from(schema.wishlistItems)
        .where(eq(schema.wishlistItems.productId, args.productId));
      let added: boolean;
      if (existing) {
        await db.delete(schema.wishlistItems).where(eq(schema.wishlistItems.id, existing.id));
        added = false;
      } else {
        await db.insert(schema.wishlistItems).values({ productId: args.productId });
        added = true;
      }
      ctx.invalidateQueries();
      return { wishlist: await loadWishlist(ctx), added };
    },
  }),

  checkout: defineAction({
    description:
      "Places an order from the current cart with shipping details and payment method, applies the PRETTY10 promo when given, clears the cart and returns the order with its tracking code.",
    request: z.object({
      name: z.string().trim().min(1, "Masukkan nama lengkapmu ya.").max(80),
      email: z.string().trim().email("Masukkan alamat email yang valid ya.").max(120),
      phone: z.string().trim().min(6, "Masukkan nomor teleponmu ya.").max(30),
      address: z.string().trim().min(1, "Masukkan alamat jalanmu ya.").max(200),
      city: z.string().trim().min(1, "Masukkan kotamu ya.").max(60),
      postal: z.string().trim().min(3, "Masukkan kode posmu ya.").max(12),
      paymentMethod: z.enum(["bank-transfer", "e-wallet", "card", "cod"]),
      promoCode: z.string().trim().max(30).default(""),
    }),
    response: z.object({ order: orderSchema }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const cart = await loadCart(ctx);
      if (cart.length === 0) throw new Error("Keranjangmu masih kosong — tambahkan sesuatu yang cantik dulu ya!");
      const totals = totalsFor(cart, args.promoCode);
      const code = `SPT-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
      const [order] = await db
        .insert(schema.orders)
        .values({
          code,
          name: args.name,
          email: args.email,
          phone: args.phone,
          address: args.address,
          city: args.city,
          postal: args.postal,
          paymentMethod: args.paymentMethod,
          subtotal: totals.subtotal,
          discount: totals.discount,
          shipping: totals.shipping,
          total: totals.total,
        })
        .returning();
      if (!order) throw new Error("Pesananmu belum bisa dibuat. Coba lagi ya.");
      await db.insert(schema.orderItems).values(
        cart.map((item) => {
          const product = productById.get(item.productId);
          return {
            orderId: order.id,
            productId: item.productId,
            productName: product?.name ?? item.productId,
            size: item.size,
            color: item.color,
            qty: item.qty,
            unitPrice: product?.price ?? 0,
          };
        }),
      );
      await db.delete(schema.cartItems);
      ctx.invalidateQueries();
      const orders = await loadOrders(ctx);
      const placed = orders.find((o) => o.code === code);
      if (!placed) throw new Error("Pesananmu belum bisa dibuat. Coba lagi ya.");
      return { order: placed };
    },
  }),

  trackOrder: defineAction({
    description: "Looks up an order by its tracking code and the email used at checkout.",
    request: z.object({
      code: z.string().trim().min(1, "Masukkan kode pesananmu ya.").max(30),
      email: z.string().trim().email("Masukkan email yang kamu pakai saat memesan ya.").max(120),
    }),
    response: z.object({ order: orderSchema.nullable() }),
    async handler(ctx, args) {
      const orders = await loadOrders(ctx);
      const found = orders.find(
        (o) =>
          o.code.toUpperCase() === args.code.trim().toUpperCase() &&
          o.email.toLowerCase() === args.email.trim().toLowerCase(),
      );
      return { order: found ?? null };
    },
  }),

  saveProfile: defineAction({
    description: "Saves the shopper's account details and default shipping address.",
    request: profileSchema.extend({
      name: z.string().trim().max(80),
      email: z.string().trim().max(120),
      phone: z.string().trim().max(30),
      address: z.string().trim().max(200),
      city: z.string().trim().max(60),
      postal: z.string().trim().max(12),
    }),
    response: z.object({ profile: profileSchema }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [existing] = await db.select().from(schema.profile).where(eq(schema.profile.id, 1));
      if (existing) {
        await db.update(schema.profile).set(args).where(eq(schema.profile.id, 1));
      } else {
        await db.insert(schema.profile).values({ id: 1, ...args });
      }
      ctx.invalidateQueries();
      return { profile: await loadProfile(ctx) };
    },
  }),

  sendMessage: defineAction({
    description: "Sends a contact-form message to the Sal Pretty Things team.",
    request: z.object({
      name: z.string().trim().min(1, "Kasih tahu namamu ya.").max(80),
      email: z.string().trim().email("Masukkan alamat email yang valid ya.").max(120),
      subject: z.string().trim().min(1, "Tambahkan subjek pesan ya.").max(120),
      body: z.string().trim().min(1, "Tulis pesanmu ya.").max(2000),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db.insert(schema.messages).values({ kind: "contact", ...args });
      return { ok: true };
    },
  }),

  subscribeNewsletter: defineAction({
    description: "Subscribes an email address to the Sal Pretty Things newsletter.",
    request: z.object({
      email: z.string().trim().email("Masukkan alamat email yang valid ya.").max(120),
    }),
    response: z.object({ ok: z.boolean() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db.insert(schema.messages).values({ kind: "newsletter", email: args.email });
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
