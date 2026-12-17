import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
Check,
ChevronDown,
CreditCard,
Heart,
Landmark,
Mail,
MapPin,
Menu,
Minus,
Package,
PackageCheck,
Phone,
Plus,
Search,
ShieldCheck,
ShoppingBag,
Sparkles,
Trash2,
Truck,
User,
Wallet,
X,
} from "lucide-react";
import { api } from "./api";
import { AdminPage } from "./Admin";
import {
CATEGORY_LABELS,
IMAGES,
ProductCard,
SallyBunny,
SectionHeading,
Stars,
formatIDR,
type Order,
type Product,
type Profile,
type Store,
} from "./ui";

// Local form-field props (the Hatch actionFields macro is not available in the Vercel build).
const FIELDS = {
  subscribeNewsletter: { email: { name: "email" } },
  checkout: {
    name: { name: "name" }, email: { name: "email" }, phone: { name: "phone" },
    address: { name: "address" }, city: { name: "city" }, postal: { name: "postal" },
  },
  saveProfile: {
    name: { name: "name" }, email: { name: "email" }, phone: { name: "phone" },
    address: { name: "address" }, city: { name: "city" }, postal: { name: "postal" },
  },
  trackOrder: { code: { name: "code" }, email: { name: "email" } },
  sendMessage: {
    name: { name: "name" }, email: { name: "email" }, subject: { name: "subject" }, body: { name: "body" },
  },
};

type ShopFilter = "all" | "tops" | "bottoms" | "accessories" | "footwear" | "new" | "best";

type View =
  | { name: "home" }
  | { name: "shop"; filter: ShopFilter; query?: string }
  | { name: "product"; id: string }
  | { name: "wishlist" }
  | { name: "cart" }
  | { name: "checkout" }
  | { name: "account" }
  | { name: "admin" }
  | { name: "tracking"; code?: string; email?: string }
  | { name: "about" }
  | { name: "contact" }
  | { name: "faq" }
  | { name: "success"; order: Order };

interface Handlers {
  go: (view: View) => void;
  openProduct: (product: Product) => void;
  toggleWishlist: (product: Product) => void;
  quickAdd: (product: Product) => void;
  addToCart: (product: Product, size: string, color: string, qty: number) => void;
  updateQty: (id: number, qty: number) => void;
  toast: (message: string) => void;
}

const FILTER_TITLES: Record<ShopFilter, { title: string; subtitle: string }> = {
  all: { title: "Belanja Semua", subtitle: "Semua hal cantik dalam satu tempat ✿" },
  tops: { title: "Atasan", subtitle: "Kaos, kemeja, blus, dan hoodie favoritmu" },
  bottoms: { title: "Bawahan", subtitle: "Jeans, kulot, dan rok untuk setiap hari cantik" },
  accessories: { title: "Aksesori", subtitle: "Tas, topi, jam tangan, dan kalung pemanis outfit" },
  footwear: { title: "Alas Kaki", subtitle: "Sneakers, sandal, dan sepatu flat yang nyaman" },
  new: { title: "Produk Terbaru", subtitle: "Koleksi paling segar dari toko kecil kami ☆" },
  best: { title: "Terlaris", subtitle: "Yang paling dicintai para Pretty Girls ♡" },
};

export function App() {
  const queryClient = useQueryClient();
  const store = useQuery({ queryKey: ["store"], queryFn: () => api.getStore() });
  const [view, setView] = useState<View>({ name: "home" });
  const [toastMsg, setToastMsg] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const toast = (message: string) => {
    setToastMsg(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(""), 3200);
  };

  const go = (next: View) => {
    setView(next);
    window.scrollTo({ top: 0 });
    document.scrollingElement?.scrollTo({ top: 0 });
    document.querySelector(".hatch-space-root")?.scrollTo({ top: 0 });
  };

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["store"] });

  const addMutation = useMutation({
    mutationFn: (args: { productId: string; size: string; color: string; qty: number }) =>
      api.addToCart(args),
    onSuccess: invalidate,
    onError: (e) => toast(e instanceof Error ? e.message : "Gagal menambah ke keranjang."),
  });
  const qtyMutation = useMutation({
    mutationFn: (args: { id: number; qty: number }) => api.updateCartItem(args),
    onSuccess: invalidate,
    onError: (e) => toast(e instanceof Error ? e.message : "Gagal mengubah keranjang."),
  });
  const wishlistMutation = useMutation({
    mutationFn: (productId: string) => api.toggleWishlist({ productId }),
    onSuccess: (res) => {
      invalidate();
      toast(res.added ? "Ditambahkan ke wishlist ♡" : "Dihapus dari wishlist.");
    },
    onError: (e) => toast(e instanceof Error ? e.message : "Gagal mengubah wishlist."),
  });

  const handlers: Handlers = {
    go,
    openProduct: (p) => go({ name: "product", id: p.id }),
    toggleWishlist: (p) => wishlistMutation.mutate(p.id),
    quickAdd: (p) => {
      const size = p.sizes.includes("M") ? "M" : (p.sizes[0] ?? "Satu Ukuran");
      const color = p.colors[0]?.name ?? "";
      addMutation.mutate(
        { productId: p.id, size, color, qty: 1 },
        { onSuccess: () => toast(`${p.name} masuk keranjang ♡`) },
      );
    },
    addToCart: (p, size, color, qty) =>
      addMutation.mutate(
        { productId: p.id, size, color, qty },
        { onSuccess: () => toast(`${p.name} masuk keranjang ♡`) },
      ),
    updateQty: (id, qty) => qtyMutation.mutate({ id, qty }),
    toast,
  };

  if (store.isPending) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#FFF6D6] px-6 text-center">
        <SallyBunny className="floaty h-36 w-auto" />
        <p className="font-display text-xl font-semibold">Membuka toko kecil kami…</p>
      </div>
    );
  }
  if (store.error || !store.data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#FFF6D6] px-6 text-center">
        <SallyBunny className="h-32 w-auto" />
        <p className="font-display text-xl font-semibold">Aduh, tokonya belum bisa dibuka.</p>
        <button
          type="button"
          onClick={() => store.refetch()}
          className="rounded-full bg-[#FF9F43] px-6 py-3 font-black text-white"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  const data = store.data;
  const cartCount = data.cart.reduce((sum, i) => sum + i.qty, 0);

  return (
    <div className="min-h-screen bg-[#FFF6D6] text-[#222222]">
      <AnnouncementBar settings={data.settings} />
      <Header
        view={view}
        cartCount={cartCount}
        wishlistCount={data.wishlist.length}
        go={go}
        products={data.products}
        openProduct={handlers.openProduct}
      />
      <main className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
        {view.name === "home" && <HomePage data={data} h={handlers} />}
        {view.name === "shop" && (
          <ShopPage
            key={`${view.filter}-${view.query ?? ""}`}
            data={data}
            h={handlers}
            filter={view.filter}
            query={view.query ?? ""}
          />
        )}
        {view.name === "product" && (
          <ProductPage key={view.id} data={data} h={handlers} productId={view.id} />
        )}
        {view.name === "wishlist" && <WishlistPage data={data} h={handlers} />}
        {view.name === "cart" && <CartPage data={data} h={handlers} />}
        {view.name === "checkout" && <CheckoutPage data={data} h={handlers} />}
        {view.name === "success" && <SuccessPage order={view.order} h={handlers} />}
        {view.name === "account" && <AccountPage data={data} h={handlers} />}
        {view.name === "admin" && <AdminPage toast={toast} goHome={() => go({ name: "home" })} />}
        {view.name === "tracking" && (
          <TrackingPage key={`${view.code ?? ""}-${view.email ?? ""}`} h={handlers} initialCode={view.code ?? ""} initialEmail={view.email ?? ""} />
        )}
        {view.name === "about" && <AboutPage h={handlers} />}
        {view.name === "contact" && <ContactPage h={handlers} />}
        {view.name === "faq" && <FaqPage h={handlers} />}
      </main>
      <Footer go={go} toast={toast} />
      {toastMsg && (
        <div
          role="status"
          className="toast-in fixed bottom-safe-offset-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#222222] px-5 py-3 text-sm font-bold text-white shadow-xl"
        >
          <Check className="h-4 w-4 text-[#FF9F43]" />
          {toastMsg}
        </div>
      )}
    </div>
  );
}

function AnnouncementBar({ settings }: { settings: Store["settings"] }) {
  return (
    <div className="bg-[#A8D8F0] px-4 py-2.5 text-center">
      <p className="text-[13px] font-black tracking-wide text-[#17455e] sm:text-sm">
        {settings.announcement}
        {settings.promoCode && (
          <span className="ml-2 rounded-full bg-white/70 px-2 py-0.5 text-xs">Kode: {settings.promoCode}</span>
        )}
      </p>
    </div>
  );
}

function Header({
  view,
  cartCount,
  wishlistCount,
  go,
  products,
  openProduct,
}: {
  view: View;
  cartCount: number;
  wishlistCount: number;
  go: (v: View) => void;
  products: Product[];
  openProduct: (p: Product) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  const nav: { label: string; view: View; active: boolean }[] = [
    { label: "Beranda", view: { name: "home" }, active: view.name === "home" },
    {
      label: "Belanja",
      view: { name: "shop", filter: "all" },
      active: view.name === "shop" && view.filter === "all",
    },
    {
      label: "Produk Terbaru",
      view: { name: "shop", filter: "new" },
      active: view.name === "shop" && view.filter === "new",
    },
    {
      label: "Terlaris",
      view: { name: "shop", filter: "best" },
      active: view.name === "shop" && view.filter === "best",
    },
    { label: "Tentang Kami", view: { name: "about" }, active: view.name === "about" },
  ];

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.subcategory.toLowerCase().includes(q) ||
          (CATEGORY_LABELS[p.category] ?? "").toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [query, products]);

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearchOpen(false);
    go({ name: "shop", filter: "all", query: query.trim() });
  };

  const iconBtn =
    "relative flex h-10 w-10 items-center justify-center rounded-full text-[#222222] transition hover:bg-[#FFF0B8]";
  const badge =
    "absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FF9F43] px-1 text-[11px] font-black text-white";

  return (
    <header className="sticky top-0 z-40 bg-[#FFF6D6]/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-2 px-4 py-3 sm:px-6">
        <button
          type="button"
          className={`${iconBtn} lg:hidden`}
          aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
        <button
          type="button"
          onClick={() => go({ name: "home" })}
          className="flex items-center gap-2 text-left"
          aria-label="Sal Pretty Things — ke Beranda"
        >
          <SallyBunny className="h-11 w-auto shrink-0" />
          <span className="leading-none">
            <span className="font-display block text-lg font-semibold sm:text-xl">
              Sal <span className="text-[#e87f1e]">Pretty</span> Things
            </span>
            <span className="hidden text-[11px] font-bold tracking-wide text-[#6f6a5e] sm:block">
              Pretty Things for Pretty Days ♡
            </span>
          </span>
        </button>
        <nav aria-label="Navigasi utama" className="mx-auto hidden items-center gap-1 lg:flex">
          {nav.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => go(item.view)}
              aria-current={item.active ? "page" : undefined}
              className={`rounded-full px-4 py-2 text-sm font-black transition ${
                item.active ? "bg-[#FF9F43] text-white" : "text-[#222222] hover:bg-[#FFF0B8]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-0.5 lg:ml-0">
          <button
            type="button"
            className={iconBtn}
            aria-label="Cari produk"
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((v) => !v)}
          >
            <Search className="h-5 w-5" />
          </button>
          <button type="button" className={iconBtn} aria-label="Akun saya" onClick={() => go({ name: "account" })}>
            <User className="h-5 w-5" />
          </button>
          <button type="button" className={iconBtn} aria-label="Wishlist" onClick={() => go({ name: "wishlist" })}>
            <Heart className="h-5 w-5" />
            {wishlistCount > 0 && <span className={badge}>{wishlistCount}</span>}
          </button>
          <button type="button" className={iconBtn} aria-label="Keranjang belanja" onClick={() => go({ name: "cart" })}>
            <ShoppingBag className="h-5 w-5" />
            {cartCount > 0 && <span className={badge}>{cartCount}</span>}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-[#f0e3bd] bg-white">
          <form onSubmit={submitSearch} className="mx-auto w-full max-w-6xl px-4 py-3 sm:px-6">
            <label htmlFor="search-input" className="sr-only">
              Cari produk
            </label>
            <div className="flex items-center gap-2 rounded-full bg-[#FFF6D6] px-4 ring-2 ring-[#FF9F43]">
              <Search className="h-5 w-5 shrink-0 text-[#e87f1e]" />
              <input
                id="search-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari blus, rok plisket, sneakers…"
                className="h-11 w-full bg-transparent font-semibold outline-none placeholder:text-[#b6ad97]"
                autoFocus
              />
              <button type="submit" className="shrink-0 rounded-full bg-[#FF9F43] px-4 py-1.5 text-sm font-black text-white">
                Cari
              </button>
            </div>
            {query.trim() && (
              <ul className="mt-2 divide-y divide-[#f6ecc9]">
                {results.length === 0 && (
                  <li className="py-3 text-sm font-semibold text-[#6f6a5e]">
                    Tidak ada produk yang cocok dengan “{query}”. Coba kata lain ya ♡
                  </li>
                )}
                {results.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 py-2 text-left"
                      onClick={() => {
                        setSearchOpen(false);
                        openProduct(p);
                      }}
                    >
                      <img src={IMAGES[p.image]} alt="" className="h-11 w-11 rounded-xl object-cover" />
                      <span className="flex-1">
                        <span className="block font-display text-sm font-semibold">{p.name}</span>
                        <span className="block text-xs font-bold text-[#6f6a5e]">
                          {CATEGORY_LABELS[p.category]} · {p.subcategory}
                        </span>
                      </span>
                      <span className="font-display text-sm font-semibold text-[#e87f1e]">{formatIDR(p.price)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </form>
        </div>
      )}

      {menuOpen && (
        <nav aria-label="Menu seluler" className="border-t border-[#f0e3bd] bg-white lg:hidden">
          <ul className="mx-auto w-full max-w-6xl px-4 py-2 sm:px-6">
            {[
              ...nav,
              { label: "Atasan", view: { name: "shop", filter: "tops" } as View, active: false },
              { label: "Bawahan", view: { name: "shop", filter: "bottoms" } as View, active: false },
              { label: "Aksesori", view: { name: "shop", filter: "accessories" } as View, active: false },
              { label: "Alas Kaki", view: { name: "shop", filter: "footwear" } as View, active: false },
              { label: "Lacak Pesanan", view: { name: "tracking" } as View, active: false },
              { label: "Hubungi Kami", view: { name: "contact" } as View, active: false },
              { label: "FAQ", view: { name: "faq" } as View, active: false },
              { label: "Admin Toko", view: { name: "admin" } as View, active: false },
            ].map((item) => (
              <li key={item.label}>
                <button
                  type="button"
                  className="w-full py-2.5 text-left font-display text-base font-medium"
                  onClick={() => {
                    setMenuOpen(false);
                    go(item.view);
                  }}
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}

function Footer({ go, toast }: { go: (v: View) => void; toast: (m: string) => void }) {
  const [email, setEmail] = useState("");
  const subscribe = useMutation({
    mutationFn: (value: string) => api.subscribeNewsletter({ email: value }),
    onSuccess: () => {
      setEmail("");
      toast("Yeay, kamu sudah terdaftar di newsletter kami ♡");
    },
    onError: (e) => toast(e instanceof Error ? e.message : "Gagal mendaftar newsletter."),
  });

  const col = (title: string, links: { label: string; view: View }[]) => (
    <div>
      <h3 className="font-display mb-3 text-base font-semibold">{title}</h3>
      <ul className="space-y-2">
        {links.map((l) => (
          <li key={l.label}>
            <button type="button" onClick={() => go(l.view)} className="text-sm font-semibold text-[#4c4636] hover:text-[#e87f1e]">
              {l.label}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <footer className="mt-4">
      <div className="scallop" style={{ ["--scallop-color" as string]: "#A8D8F0" }} aria-hidden="true" />
      <div className="bg-[#E3F2FB]">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1.4fr]">
          <div>
            <div className="flex items-center gap-2">
              <SallyBunny className="h-14 w-auto" />
              <p className="font-display text-xl font-semibold leading-tight">
                Sal <span className="text-[#e87f1e]">Pretty</span> Things
              </p>
            </div>
            <p className="mt-3 max-w-xs text-sm font-semibold text-[#4c4636]">
              Pretty Things for Pretty Days. Butik kecil penuh hal-hal lucu untuk membuat setiap outfitmu
              sedikit lebih manis ♡
            </p>
          </div>
          {col("Belanja", [
            { label: "Semua Produk", view: { name: "shop", filter: "all" } },
            { label: "Atasan", view: { name: "shop", filter: "tops" } },
            { label: "Bawahan", view: { name: "shop", filter: "bottoms" } },
            { label: "Aksesori", view: { name: "shop", filter: "accessories" } },
            { label: "Alas Kaki", view: { name: "shop", filter: "footwear" } },
            { label: "Produk Terbaru", view: { name: "shop", filter: "new" } },
            { label: "Terlaris", view: { name: "shop", filter: "best" } },
          ])}
          {col("Bantuan", [
            { label: "Akun Saya", view: { name: "account" } },
            { label: "Lacak Pesanan", view: { name: "tracking" } },
            { label: "Tentang Kami", view: { name: "about" } },
            { label: "Hubungi Kami", view: { name: "contact" } },
            { label: "FAQ", view: { name: "faq" } },
            { label: "Admin Toko", view: { name: "admin" } },
          ])}
          <div>
            <h3 className="font-display mb-3 text-base font-semibold">Ikut Klub Pretty ✿</h3>
            <p className="text-sm font-semibold text-[#4c4636]">
              Daftar newsletter untuk info koleksi baru dan promo manis, langsung ke emailmu.
            </p>
            <form
              className="mt-3 flex overflow-hidden rounded-full bg-white ring-2 ring-[#A8D8F0] focus-within:ring-[#FF9F43]"
              onSubmit={(e) => {
                e.preventDefault();
                if (email.trim()) subscribe.mutate(email.trim());
                else toast("Masukkan emailmu dulu ya ♡");
              }}
            >
              <label htmlFor="newsletter-email" className="sr-only">
                Email untuk newsletter
              </label>
              <input
                {...FIELDS.subscribeNewsletter.email}
                id="newsletter-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@kamu.com"
                className="h-11 w-full px-4 font-semibold outline-none placeholder:text-[#b6ad97]"
              />
              <button
                type="submit"
                disabled={subscribe.isPending}
                className="shrink-0 bg-[#FF9F43] px-5 font-black text-white transition hover:bg-[#f08a26] disabled:opacity-60"
              >
                Daftar
              </button>
            </form>
            <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-[#4c4636]">
              <Mail className="h-4 w-4 text-[#e87f1e]" /> halo@salprettythings.id
            </p>
            <p className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-[#4c4636]">
              <Phone className="h-4 w-4 text-[#e87f1e]" /> +62 812-3456-7890
            </p>
            <p className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-[#4c4636]">
              <MapPin className="h-4 w-4 text-[#e87f1e]" /> Jakarta, Indonesia
            </p>
          </div>
        </div>
        <div className="border-t border-white/70 py-4 text-center text-xs font-bold text-[#4c4636]">
          © {new Date().getFullYear()} Sal Pretty Things · Dibuat dengan ♡ oleh Sally Bunny
        </div>
      </div>
    </footer>
  );
}

/* ---------------------------------- Beranda --------------------------------- */

function ProductGrid({ products, data, h }: { products: Product[]; data: Store; h: Handlers }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard
          key={p.id}
          product={p}
          wishlisted={data.wishlist.includes(p.id)}
          onOpen={h.openProduct}
          onToggleWishlist={h.toggleWishlist}
          onAddToCart={h.quickAdd}
        />
      ))}
    </div>
  );
}

function HomePage({ data, h }: { data: Store; h: Handlers }) {
  const newArrivals = data.products.filter((p) => p.isNew).slice(0, 8);
  const bestSellers = data.products.filter((p) => p.isBestSeller).slice(0, 8);
  const categories: { filter: ShopFilter; title: string; items: string; image: string; bg: string }[] = [
    { filter: "tops", title: "ATASAN", items: "Kaos · Kemeja · Blus · Hoodie", image: "tops-4", bg: "#E3F2FB" },
    { filter: "bottoms", title: "BAWAHAN", items: "Jeans · Kulot · Rok", image: "bottoms-2", bg: "#FFF0B8" },
    { filter: "accessories", title: "AKSESORI", items: "Tas · Topi · Jam · Kalung", image: "accessories-1", bg: "#FDE7EF" },
    { filter: "footwear", title: "ALAS KAKI", items: "Sneakers · Sandal · Flat", image: "footwear-3", bg: "#E3F2FB" },
  ];

  return (
    <div className="pt-5">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[28px] bg-white shadow-[0_4px_24px_rgba(120,90,20,0.10)] ring-1 ring-[#f3e7c3]">
        <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-[#A8D8F0]/50" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-20 right-1/3 h-48 w-48 rounded-full bg-[#FFF0B8]" aria-hidden="true" />
        <span className="pointer-events-none absolute left-[46%] top-6 hidden text-2xl text-[#FF9F43] md:block" aria-hidden="true">✿</span>
        <span className="pointer-events-none absolute bottom-8 left-8 hidden text-xl text-[#A8D8F0] md:block" aria-hidden="true">☆</span>
        <div className="relative grid items-center gap-6 p-6 sm:p-10 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF6D6] px-3.5 py-1.5 text-xs font-black tracking-wide text-[#e87f1e] ring-1 ring-[#FF9F43]/50">
              <Sparkles className="h-3.5 w-3.5" /> KOLEKSI PASTEL TERBARU SUDAH TIBA
            </p>
            <h1 className="font-display mt-4 text-4xl font-semibold leading-[1.08] sm:text-5xl">
              Pretty Things
              <br />
              for <span className="text-[#e87f1e]">Pretty Days.</span>
            </h1>
            <p className="mt-4 max-w-md text-base font-semibold text-[#6f6a5e] sm:text-lg">
              Temukan favorit harianmu dan buat setiap outfit terasa sedikit lebih manis.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => h.go({ name: "shop", filter: "all" })}
                className="rounded-full bg-[#FF9F43] px-7 py-3.5 font-display text-base font-semibold tracking-wide text-white shadow-[0_6px_18px_rgba(255,159,67,0.5)] transition hover:bg-[#f08a26] active:scale-95"
              >
                BELANJA SEKARANG
              </button>
              <button
                type="button"
                onClick={() => h.go({ name: "shop", filter: "new" })}
                className="rounded-full bg-white px-7 py-3.5 font-display text-base font-semibold tracking-wide text-[#222222] ring-2 ring-[#A8D8F0] transition hover:bg-[#E3F2FB] active:scale-95"
              >
                JELAJAHI KOLEKSI
              </button>
            </div>
            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-sm font-bold text-[#6f6a5e]">
              <span className="flex items-center gap-1.5"><Truck className="h-4 w-4 text-[#e87f1e]" /> Gratis ongkir ≥ Rp300rb</span>
              <span className="flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-[#e87f1e]" /> Pembayaran aman</span>
              <span className="flex items-center gap-1.5"><PackageCheck className="h-4 w-4 text-[#e87f1e]" /> Retur mudah 14 hari</span>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-sm">
            <img
              src={IMAGES.hero}
              alt="Model memakai outfit pastel Sal Pretty Things"
              className="aspect-[4/5] w-full rounded-[24px] object-cover ring-4 ring-[#FFF6D6]"
            />
            <SallyBunny className="floaty absolute -bottom-4 -left-6 h-32 w-auto drop-shadow-lg sm:-left-10 sm:h-40" />
            <div className="absolute -right-2 top-5 rotate-6 rounded-2xl bg-[#FF9F43] px-3.5 py-2 text-center text-white shadow-lg">
              <p className="font-display text-lg font-semibold leading-none">-10%</p>
              <p className="text-[10px] font-black tracking-wide">PESANAN PERTAMA</p>
            </div>
          </div>
        </div>
      </section>

      {/* Kategori */}
      <section className="mt-12">
        <SectionHeading title="Belanja per Kategori" subtitle="Pilih favoritmu dan mulai bergaya ✿" />
        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {categories.map((c) => (
            <button
              key={c.filter}
              type="button"
              onClick={() => h.go({ name: "shop", filter: c.filter })}
              className="group overflow-hidden rounded-[var(--radius)] text-left shadow-[0_2px_14px_rgba(120,90,20,0.08)] ring-1 ring-[#f3e7c3] transition hover:-translate-y-1"
              style={{ backgroundColor: c.bg }}
              aria-label={`Belanja kategori ${c.title}`}
            >
              <img
                src={IMAGES[c.image]}
                alt={`Kategori ${c.title}`}
                className="aspect-[5/4] w-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
              />
              <span className="block p-4">
                <span className="font-display block text-lg font-semibold tracking-wide">{c.title}</span>
                <span className="mt-0.5 block text-xs font-bold text-[#6f6a5e] sm:text-sm">{c.items}</span>
                <span className="mt-2 inline-block rounded-full bg-white px-3 py-1 text-xs font-black text-[#e87f1e]">
                  Lihat Semua →
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Produk terbaru */}
      <section className="mt-14">
        <SectionHeading
          title="Produk Terbaru"
          subtitle="Baru mendarat di toko kecil kami, jangan sampai kehabisan ☆"
          actionLabel="Lihat Semua"
          onAction={() => h.go({ name: "shop", filter: "new" })}
        />
        <ProductGrid products={newArrivals} data={data} h={h} />
      </section>

      {/* Banner promo */}
      {data.settings.promoCode && (
      <section className="relative mt-14 overflow-hidden rounded-[28px] bg-[#A8D8F0] px-6 py-10 text-center sm:px-10">
        <span className="pointer-events-none absolute left-6 top-5 text-2xl text-white/80" aria-hidden="true">♡</span>
        <span className="pointer-events-none absolute bottom-5 right-8 text-2xl text-white/80" aria-hidden="true">✿</span>
        <span className="pointer-events-none absolute right-16 top-6 text-xl text-white/70" aria-hidden="true">☆</span>
        <SallyBunny className="mx-auto h-24 w-auto" />
        <h2 className="font-display mt-2 text-3xl font-semibold text-[#17455e] sm:text-4xl">Hadiah Kecil untukmu!</h2>
        <p className="mx-auto mt-2 max-w-md font-bold text-[#2c5a75]">
          Dapatkan DISKON {data.settings.promoRatePercent}% untuk pesanan pertamamu dengan kode{" "}
          <span className="rounded-full bg-white px-2.5 py-0.5 font-black text-[#e87f1e]">{data.settings.promoCode}</span>
        </p>
        <button
          type="button"
          onClick={() => h.go({ name: "shop", filter: "all" })}
          className="mt-5 rounded-full bg-[#FF9F43] px-8 py-3.5 font-display text-base font-semibold tracking-wide text-white shadow-[0_6px_18px_rgba(255,159,67,0.55)] transition hover:bg-[#f08a26] active:scale-95"
        >
          BELANJA SEKARANG
        </button>
      </section>
      )}

      {/* Terlaris */}
      <section className="mt-14">
        <SectionHeading
          title="Terlaris"
          subtitle="Paling dicintai, paling cepat habis ♡"
          actionLabel="Lihat Semua"
          onAction={() => h.go({ name: "shop", filter: "best" })}
        />
        <ProductGrid products={bestSellers} data={data} h={h} />
      </section>

      {/* Tentang brand */}
      <section className="mt-14 grid items-center gap-8 rounded-[28px] bg-white p-6 shadow-[0_2px_14px_rgba(120,90,20,0.08)] ring-1 ring-[#f3e7c3] sm:p-10 lg:grid-cols-[auto_1fr]">
        <div className="relative mx-auto">
          <div className="absolute inset-0 -m-3 rounded-full bg-[#FFF6D6]" aria-hidden="true" />
          <SallyBunny className="relative h-48 w-auto sm:h-56" />
        </div>
        <div className="text-center lg:text-left">
          <h2 className="font-display text-3xl font-semibold">Selamat Datang di Dunia Kecil Kami!</h2>
          <p className="mx-auto mt-3 max-w-xl font-semibold leading-relaxed text-[#6f6a5e] lg:mx-0">
            Sal Pretty Things adalah tujuan kecilmu untuk fashion lucu, kasual, dan feminin — terinspirasi
            butik Korea, moodboard pastel, dan Sally Bunny, maskot kelinci orisinal kami. Setiap potong
            dipilih untuk membuat hari-harimu terasa sedikit lebih cantik.
          </p>
          <button
            type="button"
            onClick={() => h.go({ name: "about" })}
            className="mt-5 rounded-full bg-[#FF9F43] px-6 py-3 font-display font-semibold text-white transition hover:bg-[#f08a26] active:scale-95"
          >
            Kenalan dengan Kami
          </button>
        </div>
      </section>
    </div>
  );
}

/* ---------------------------------- Belanja --------------------------------- */

type SortKey = "featured" | "price-asc" | "price-desc" | "rating" | "name";

function ShopPage({
  data,
  h,
  filter,
  query,
}: {
  data: Store;
  h: Handlers;
  filter: ShopFilter;
  query: string;
}) {
  const [sort, setSort] = useState<SortKey>("featured");
  const [maxPrice, setMaxPrice] = useState(500000);
  const [onlySale, setOnlySale] = useState(false);

  const chips: { key: ShopFilter; label: string }[] = [
    { key: "all", label: "Semua" },
    { key: "tops", label: "Atasan" },
    { key: "bottoms", label: "Bawahan" },
    { key: "accessories", label: "Aksesori" },
    { key: "footwear", label: "Alas Kaki" },
    { key: "new", label: "Terbaru" },
    { key: "best", label: "Terlaris" },
  ];

  const products = useMemo(() => {
    let list = data.products.filter((p) => {
      if (filter === "new") return p.isNew;
      if (filter === "best") return p.isBestSeller;
      if (filter === "all") return true;
      return p.category === filter;
    });
    if (query) {
      const q = query.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.subcategory.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q),
      );
    }
    list = list.filter((p) => p.price <= maxPrice && (!onlySale || p.compareAt !== null));
    const sorted = [...list];
    if (sort === "price-asc") sorted.sort((a, b) => a.price - b.price);
    if (sort === "price-desc") sorted.sort((a, b) => b.price - a.price);
    if (sort === "rating") sorted.sort((a, b) => b.rating - a.rating);
    if (sort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name, "id"));
    return sorted;
  }, [data.products, filter, query, maxPrice, onlySale, sort]);

  const meta = FILTER_TITLES[filter];

  return (
    <div className="pt-8">
      <h1 className="font-display text-3xl font-semibold sm:text-4xl">
        {query ? `Hasil untuk “${query}”` : meta.title} <span className="text-[#FF9F43]">♡</span>
      </h1>
      <p className="mt-1 font-semibold text-[#6f6a5e]">{meta.subtitle}</p>

      <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Filter kategori">
        {chips.map((chip) => (
          <button
            key={chip.key}
            type="button"
            onClick={() => h.go({ name: "shop", filter: chip.key })}
            aria-pressed={filter === chip.key}
            className={`rounded-full px-4 py-2 text-sm font-black transition ${
              filter === chip.key
                ? "bg-[#FF9F43] text-white shadow-[0_4px_12px_rgba(255,159,67,0.45)]"
                : "bg-white text-[#222222] ring-1 ring-[#f0e3bd] hover:bg-[#FFF0B8]"
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[var(--radius)] bg-white p-4 ring-1 ring-[#f3e7c3]">
        <label className="flex items-center gap-2 text-sm font-bold">
          Urutkan
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="rounded-full bg-[#FFF6D6] px-3 py-1.5 font-bold outline-none ring-1 ring-[#f0e3bd]"
            aria-label="Urutkan produk"
          >
            <option value="featured">Unggulan</option>
            <option value="price-asc">Harga: Terendah</option>
            <option value="price-desc">Harga: Tertinggi</option>
            <option value="rating">Rating Tertinggi</option>
            <option value="name">Nama A–Z</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm font-bold">
          Maks. {formatIDR(maxPrice)}
          <input
            type="range"
            min={50000}
            max={500000}
            step={10000}
            value={maxPrice}
            onChange={(e) => setMaxPrice(Number(e.target.value))}
            aria-label="Harga maksimum"
            className="w-32 accent-[#FF9F43]"
          />
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm font-bold">
          <input
            type="checkbox"
            checked={onlySale}
            onChange={(e) => setOnlySale(e.target.checked)}
            className="h-5 w-5 accent-[#FF9F43]"
          />
          Sedang diskon saja
        </label>
        <span className="ml-auto text-sm font-bold text-[#6f6a5e]">{products.length} produk</span>
      </div>

      {products.length === 0 ? (
        <EmptyState
          title="Belum ada yang cocok di sini"
          message="Coba longgarkan filter harga atau jelajahi kategori lain ya ♡"
          actionLabel="Lihat Semua Produk"
          onAction={() => h.go({ name: "shop", filter: "all" })}
        />
      ) : (
        <div className="mt-6">
          <ProductGrid products={products} data={data} h={h} />
        </div>
      )}
    </div>
  );
}

function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
}: {
  title: string;
  message: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="mt-8 flex flex-col items-center rounded-[28px] bg-white px-6 py-12 text-center ring-1 ring-[#f3e7c3]">
      <SallyBunny className="h-32 w-auto opacity-90" />
      <h2 className="font-display mt-3 text-2xl font-semibold">{title}</h2>
      <p className="mt-1.5 max-w-sm font-semibold text-[#6f6a5e]">{message}</p>
      <button
        type="button"
        onClick={onAction}
        className="mt-5 rounded-full bg-[#FF9F43] px-6 py-3 font-display font-semibold text-white transition hover:bg-[#f08a26] active:scale-95"
      >
        {actionLabel}
      </button>
    </div>
  );
}

/* ------------------------------- Detail Produk ------------------------------ */

function ProductPage({ data, h, productId }: { data: Store; h: Handlers; productId: string }) {
  const product = data.products.find((p) => p.id === productId);
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [qty, setQty] = useState(1);
  const [error, setError] = useState("");

  useEffect(() => {
    if (product) {
      setSize(product.sizes.includes("M") ? "M" : (product.sizes[0] ?? ""));
      setColor(product.colors[0]?.name ?? "");
      setQty(1);
      setError("");
    }
  }, [product]);

  if (!product) {
    return (
      <EmptyState
        title="Produk tidak ditemukan"
        message="Mungkin produknya sudah habis atau pindah tempat. Yuk lihat yang lain ♡"
        actionLabel="Belanja Semua"
        onAction={() => h.go({ name: "shop", filter: "all" })}
      />
    );
  }

  const wishlisted = data.wishlist.includes(product.id);
  const related = data.products
    .filter((p) => p.category === product.category && p.id !== product.id)
    .slice(0, 4);
  const discount = product.compareAt
    ? Math.round(((product.compareAt - product.price) / product.compareAt) * 100)
    : 0;

  const add = (thenGoCart: boolean) => {
    if (!size) {
      setError("Pilih ukuran dulu ya ♡");
      return;
    }
    if (!color) {
      setError("Pilih warna dulu ya ♡");
      return;
    }
    setError("");
    h.addToCart(product, size, color, qty);
    if (thenGoCart) setTimeout(() => h.go({ name: "cart" }), 350);
  };

  return (
    <div className="pt-6">
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-sm font-bold text-[#6f6a5e]">
        <button type="button" className="hover:text-[#e87f1e]" onClick={() => h.go({ name: "home" })}>Beranda</button>
        <span aria-hidden="true">/</span>
        <button
          type="button"
          className="hover:text-[#e87f1e]"
          onClick={() => h.go({ name: "shop", filter: product.category as ShopFilter })}
        >
          {CATEGORY_LABELS[product.category]}
        </button>
        <span aria-hidden="true">/</span>
        <span className="text-[#222222]">{product.name}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
        <div className="relative">
          <img
            src={IMAGES[product.image]}
            alt={product.name}
            className="aspect-[4/5] w-full rounded-[28px] object-cover shadow-[0_4px_24px_rgba(120,90,20,0.12)] ring-1 ring-[#f3e7c3]"
          />
          <div className="absolute left-4 top-4 flex flex-col gap-1.5">
            {product.isNew && (
              <span className="rounded-full bg-[#A8D8F0] px-3 py-1 text-xs font-black text-[#17455e]">BARU</span>
            )}
            {product.isBestSeller && (
              <span className="rounded-full bg-[#222222] px-3 py-1 text-xs font-black text-white">TERLARIS</span>
            )}
            {discount > 0 && (
              <span className="rounded-full bg-[#FF9F43] px-3 py-1 text-xs font-black text-white">-{discount}%</span>
            )}
          </div>
          <SallyBunny className="absolute -bottom-3 right-4 h-24 w-auto drop-shadow-md" aria-hidden="true" />
        </div>

        <div className="rounded-[28px] bg-white p-6 ring-1 ring-[#f3e7c3] sm:p-8">
          <p className="text-xs font-black uppercase tracking-wider text-[#8fb9d4]">
            {CATEGORY_LABELS[product.category]} · {product.subcategory}
          </p>
          <h1 className="font-display mt-1.5 text-3xl font-semibold leading-tight">{product.name}</h1>
          <div className="mt-2 flex items-center gap-2">
            <Stars rating={product.rating} />
            <span className="text-sm font-bold text-[#6f6a5e]">
              {product.rating.toLocaleString("id-ID")} · {product.reviews} ulasan
            </span>
          </div>
          <div className="mt-4 flex items-baseline gap-3">
            <p className="font-display text-3xl font-semibold text-[#e87f1e]">{formatIDR(product.price)}</p>
            {product.compareAt && (
              <p className="text-lg font-bold text-[#b6ad97] line-through">{formatIDR(product.compareAt)}</p>
            )}
          </div>
          <p className="mt-4 font-semibold leading-relaxed text-[#4c4636]">{product.description}</p>

          <div className="mt-6">
            <p className="font-display font-semibold">
              Warna: <span className="text-[#e87f1e]">{color}</span>
            </p>
            <div className="mt-2 flex flex-wrap gap-2.5" role="group" aria-label="Pilih warna">
              {product.colors.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setColor(c.name)}
                  aria-label={`Warna ${c.name}`}
                  aria-pressed={color === c.name}
                  title={c.name}
                  className={`h-10 w-10 rounded-full ring-2 ring-offset-2 transition ${
                    color === c.name ? "ring-[#FF9F43]" : "ring-[#e9dfc4] hover:ring-[#FF9F43]/60"
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          <div className="mt-6">
            <p className="font-display font-semibold">
              Ukuran: <span className="text-[#e87f1e]">{size}</span>
            </p>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Pilih ukuran">
              {product.sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  aria-pressed={size === s}
                  className={`min-w-12 rounded-full px-4 py-2.5 font-black transition ${
                    size === s
                      ? "bg-[#FF9F43] text-white shadow-[0_4px_12px_rgba(255,159,67,0.45)]"
                      : "bg-[#FFF6D6] text-[#222222] ring-1 ring-[#f0e3bd] hover:ring-[#FF9F43]"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 flex items-center gap-4">
            <p className="font-display font-semibold">Jumlah</p>
            <div className="flex items-center rounded-full bg-[#FFF6D6] ring-1 ring-[#f0e3bd]">
              <button
                type="button"
                aria-label="Kurangi jumlah"
                className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-[#FFF0B8]"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center font-black" aria-live="polite">{qty}</span>
              <button
                type="button"
                aria-label="Tambah jumlah"
                className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-[#FFF0B8]"
                onClick={() => setQty((q) => Math.min(99, q + 1))}
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-4 rounded-2xl bg-[#FDE7EF] px-4 py-2.5 text-sm font-bold text-[#a33b5e]">
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => add(false)}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#FF9F43] px-6 py-3.5 font-display text-base font-semibold text-white shadow-[0_6px_18px_rgba(255,159,67,0.5)] transition hover:bg-[#f08a26] active:scale-95"
            >
              <ShoppingBag className="h-5 w-5" /> Tambah ke Keranjang
            </button>
            <button
              type="button"
              onClick={() => add(true)}
              className="flex-1 rounded-full bg-[#222222] px-6 py-3.5 font-display text-base font-semibold text-white transition hover:bg-black active:scale-95"
            >
              Beli Sekarang
            </button>
            <button
              type="button"
              onClick={() => h.toggleWishlist(product)}
              aria-label={wishlisted ? "Hapus dari wishlist" : "Tambah ke wishlist"}
              aria-pressed={wishlisted}
              className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-[#FFF6D6] ring-2 ring-[#FF9F43] transition hover:scale-105"
            >
              <Heart className="h-6 w-6" fill={wishlisted ? "#FF9F43" : "none"} color="#FF9F43" />
            </button>
          </div>

          <ul className="mt-7 space-y-2 border-t border-dashed border-[#f0e3bd] pt-5">
            {product.details.map((d) => (
              <li key={d} className="flex items-start gap-2 text-sm font-semibold text-[#4c4636]">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#e87f1e]" /> {d}
              </li>
            ))}
          </ul>
          <div className="mt-5 grid grid-cols-3 gap-2 text-center text-xs font-bold text-[#6f6a5e]">
            <span className="rounded-2xl bg-[#E3F2FB] px-2 py-3"><Truck className="mx-auto mb-1 h-5 w-5 text-[#2c5a75]" />Kirim 1–3 hari</span>
            <span className="rounded-2xl bg-[#FFF6D6] px-2 py-3"><ShieldCheck className="mx-auto mb-1 h-5 w-5 text-[#e87f1e]" />Pembayaran aman</span>
            <span className="rounded-2xl bg-[#FDE7EF] px-2 py-3"><PackageCheck className="mx-auto mb-1 h-5 w-5 text-[#a33b5e]" />Retur 14 hari</span>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <SectionHeading title="Kamu Mungkin Suka" subtitle="Pasangan cantik untuk pilihanmu ✿" />
          <ProductGrid products={related} data={data} h={h} />
        </section>
      )}
    </div>
  );
}

/* --------------------------- Wishlist & Keranjang --------------------------- */

function WishlistPage({ data, h }: { data: Store; h: Handlers }) {
  const products = data.wishlist
    .map((id) => data.products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  return (
    <div className="pt-8">
      <h1 className="font-display text-3xl font-semibold sm:text-4xl">
        Wishlist Saya <span className="text-[#FF9F43]">♡</span>
      </h1>
      <p className="mt-1 font-semibold text-[#6f6a5e]">
        {products.length > 0
          ? `${products.length} hal cantik yang kamu simpan untuk nanti`
          : "Simpan hal-hal cantik yang kamu incar di sini"}
      </p>
      {products.length === 0 ? (
        <EmptyState
          title="Wishlistmu masih kosong"
          message="Ketuk ikon hati pada produk yang kamu suka, nanti semuanya berkumpul di sini ♡"
          actionLabel="Mulai Belanja"
          onAction={() => h.go({ name: "shop", filter: "all" })}
        />
      ) : (
        <div className="mt-6">
          <ProductGrid products={products} data={data} h={h} />
        </div>
      )}
    </div>
  );
}

function cartTotals(data: Store, promoCode: string) {
  const s = data.settings;
  const subtotal = data.cart.reduce((sum, item) => {
    const p = data.products.find((prod) => prod.id === item.productId);
    return sum + (p ? p.price * item.qty : 0);
  }, 0);
  const promoValid = s.promoCode.trim() !== "" && promoCode.trim().toUpperCase() === s.promoCode.trim().toUpperCase();
  const discount = promoValid ? Math.round((subtotal * s.promoRatePercent) / 100) : 0;
  const shipping = subtotal === 0 || subtotal - discount >= s.freeShippingThreshold ? 0 : s.shippingFee;
  return { subtotal, discount, shipping, total: subtotal - discount + shipping };
}

function OrderSummary({
  data,
  promoCode,
  setPromoCode,
  children,
}: {
  data: Store;
  promoCode: string;
  setPromoCode?: (v: string) => void;
  children?: ReactNode;
}) {
  const t = cartTotals(data, promoCode);
  const toFreeShipping = Math.max(0, data.settings.freeShippingThreshold - (t.subtotal - t.discount));
  return (
    <aside className="h-fit rounded-[28px] bg-white p-6 ring-1 ring-[#f3e7c3]">
      <h2 className="font-display text-xl font-semibold">Ringkasan Pesanan</h2>
      {toFreeShipping > 0 ? (
        <p className="mt-3 rounded-2xl bg-[#E3F2FB] px-4 py-3 text-sm font-bold text-[#2c5a75]">
          Belanja {formatIDR(toFreeShipping)} lagi untuk <span className="font-black">gratis ongkir</span> ♡
        </p>
      ) : (
        <p className="mt-3 rounded-2xl bg-[#E3F2FB] px-4 py-3 text-sm font-bold text-[#2c5a75]">
          Yeay! Kamu dapat <span className="font-black">gratis ongkir</span> ♡
        </p>
      )}
      {setPromoCode && (
        <div className="mt-4">
          <label htmlFor="promo-code" className="text-sm font-black">
            Kode promo
          </label>
          <input
            id="promo-code"
            value={promoCode}
            onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
            placeholder={data.settings.promoCode ? `Coba ${data.settings.promoCode}` : "Kode promo"}
            className="mt-1.5 h-11 w-full rounded-full bg-[#FFF6D6] px-4 font-bold uppercase outline-none ring-1 ring-[#f0e3bd] placeholder:normal-case placeholder:text-[#b6ad97] focus:ring-2 focus:ring-[#FF9F43]"
          />
          {promoCode.trim() &&
            (t.discount > 0 ? (
              <p className="mt-1.5 text-sm font-bold text-[#2e7d4f]">Kode diterima! Diskon {data.settings.promoRatePercent}% diterapkan ♡</p>
            ) : (
              <p className="mt-1.5 text-sm font-bold text-[#a33b5e]">Kode itu belum kami kenal.</p>
            ))}
        </div>
      )}
      <dl className="mt-5 space-y-2.5 text-sm font-bold text-[#4c4636]">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd>{formatIDR(t.subtotal)}</dd>
        </div>
        {t.discount > 0 && (
          <div className="flex justify-between text-[#2e7d4f]">
            <dt>Diskon ({data.settings.promoCode})</dt>
            <dd>-{formatIDR(t.discount)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt>Ongkos kirim</dt>
          <dd>{t.shipping === 0 ? "Gratis" : formatIDR(t.shipping)}</dd>
        </div>
        <div className="flex justify-between border-t border-dashed border-[#f0e3bd] pt-3 font-display text-lg font-semibold text-[#222222]">
          <dt>Total</dt>
          <dd className="text-[#e87f1e]">{formatIDR(t.total)}</dd>
        </div>
      </dl>
      {children}
    </aside>
  );
}

function CartPage({ data, h }: { data: Store; h: Handlers }) {
  const [promoCode, setPromoCode] = useState("");
  const lines = data.cart
    .map((item) => ({ item, product: data.products.find((p) => p.id === item.productId) }))
    .filter((l): l is { item: (typeof data.cart)[number]; product: Product } => Boolean(l.product));

  return (
    <div className="pt-8">
      <h1 className="font-display text-3xl font-semibold sm:text-4xl">
        Keranjang Belanja <span className="text-[#FF9F43]">♡</span>
      </h1>
      <p className="mt-1 font-semibold text-[#6f6a5e]">
        {lines.length > 0 ? "Periksa pilihan cantikmu sebelum checkout" : "Keranjangmu menunggu diisi hal-hal cantik"}
      </p>
      {lines.length === 0 ? (
        <EmptyState
          title="Keranjangmu masih kosong"
          message="Sally Bunny sudah menyiapkan banyak hal lucu untukmu. Yuk lihat-lihat dulu ✿"
          actionLabel="Belanja Sekarang"
          onAction={() => h.go({ name: "shop", filter: "all" })}
        />
      ) : (
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
          <ul className="space-y-3">
            {lines.map(({ item, product }) => (
              <li
                key={item.id}
                className="flex gap-4 rounded-[var(--radius)] bg-white p-3.5 ring-1 ring-[#f3e7c3] sm:p-4"
              >
                <button type="button" onClick={() => h.openProduct(product)} aria-label={`Lihat ${product.name}`}>
                  <img src={IMAGES[product.image]} alt={product.name} className="h-24 w-20 rounded-2xl object-cover sm:h-28 sm:w-24" />
                </button>
                <div className="flex flex-1 flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display font-semibold leading-snug">{product.name}</h3>
                      <p className="mt-0.5 text-xs font-bold text-[#6f6a5e]">
                        Ukuran {item.size} · Warna {item.color}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={`Hapus ${product.name} dari keranjang`}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#a33b5e] transition hover:bg-[#FDE7EF]"
                      onClick={() => {
                        h.updateQty(item.id, 0);
                        h.toast(`${product.name} dihapus dari keranjang.`);
                      }}
                    >
                      <Trash2 className="h-[18px] w-[18px]" />
                    </button>
                  </div>
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
                    <div className="flex items-center rounded-full bg-[#FFF6D6] ring-1 ring-[#f0e3bd]">
                      <button
                        type="button"
                        aria-label={`Kurangi jumlah ${product.name}`}
                        className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#FFF0B8]"
                        onClick={() => h.updateQty(item.id, item.qty - 1)}
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-7 text-center text-sm font-black">{item.qty}</span>
                      <button
                        type="button"
                        aria-label={`Tambah jumlah ${product.name}`}
                        className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#FFF0B8]"
                        onClick={() => h.updateQty(item.id, Math.min(99, item.qty + 1))}
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="font-display text-base font-semibold text-[#e87f1e]">
                      {formatIDR(product.price * item.qty)}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <OrderSummary data={data} promoCode={promoCode} setPromoCode={setPromoCode}>
            <button
              type="button"
              onClick={() => h.go({ name: "checkout" })}
              className="mt-5 w-full rounded-full bg-[#FF9F43] py-3.5 font-display text-base font-semibold text-white shadow-[0_6px_18px_rgba(255,159,67,0.5)] transition hover:bg-[#f08a26] active:scale-95"
            >
              Lanjut ke Checkout
            </button>
            <button
              type="button"
              onClick={() => h.go({ name: "shop", filter: "all" })}
              className="mt-2.5 w-full rounded-full bg-[#FFF6D6] py-3 font-display font-semibold ring-1 ring-[#f0e3bd] transition hover:bg-[#FFF0B8]"
            >
              Lanjut Belanja
            </button>
          </OrderSummary>
        </div>
      )}
    </div>
  );
}

/* --------------------------------- Checkout --------------------------------- */

const PAYMENT_METHODS = [
  { value: "bank-transfer", label: "Transfer Bank", hint: "BCA, Mandiri, BRI, BNI", icon: Landmark },
  { value: "e-wallet", label: "E-Wallet", hint: "OVO, DANA, GoPay, ShopeePay", icon: Wallet },
  { value: "card", label: "Kartu Kredit/Debit", hint: "Visa, Mastercard, JCB", icon: CreditCard },
  { value: "cod", label: "Bayar di Tempat (COD)", hint: "Bayar saat paket tiba", icon: Package },
] as const;

function CheckoutPage({ data, h }: { data: Store; h: Handlers }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<Profile>({ ...data.profile });
  const [paymentMethod, setPaymentMethod] = useState<(typeof PAYMENT_METHODS)[number]["value"]>("e-wallet");
  const [promoCode, setPromoCode] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setForm((prev) => (prev.name || prev.email ? prev : { ...data.profile }));
    // hanya isi awal dari profil tersimpan
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkout = useMutation({
    mutationFn: () =>
      api.checkout({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        postal: form.postal.trim(),
        paymentMethod,
        promoCode: promoCode.trim(),
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["store"] });
      h.go({ name: "success", order: res.order });
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Pesanan belum bisa dibuat. Coba lagi ya."),
  });

  if (data.cart.length === 0) {
    return (
      <EmptyState
        title="Tidak ada yang di-checkout"
        message="Keranjangmu kosong. Tambahkan dulu hal cantik yang kamu mau ♡"
        actionLabel="Mulai Belanja"
        onAction={() => h.go({ name: "shop", filter: "all" })}
      />
    );
  }

  const field = (
    label: string,
    key: keyof Profile,
    props: { type?: string; placeholder?: string; autoComplete?: string } = {},
  ) => (
    <div>
      <label htmlFor={`checkout-${key}`} className="text-sm font-black">
        {label}
      </label>
      <input
        {...FIELDS.checkout[key]}
        id={`checkout-${key}`}
        type={props.type ?? "text"}
        autoComplete={props.autoComplete}
        value={form[key]}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
        placeholder={props.placeholder}
        className="mt-1.5 h-12 w-full rounded-2xl bg-[#FFF6D6] px-4 font-semibold outline-none ring-1 ring-[#f0e3bd] placeholder:text-[#b6ad97] focus:ring-2 focus:ring-[#FF9F43]"
      />
    </div>
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return setError("Masukkan nama lengkapmu ya ♡");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      return setError("Masukkan alamat email yang valid ya ♡");
    if (form.phone.trim().length < 6) return setError("Masukkan nomor teleponmu ya ♡");
    if (!form.address.trim()) return setError("Masukkan alamat jalanmu ya ♡");
    if (!form.city.trim()) return setError("Masukkan kotamu ya ♡");
    if (form.postal.trim().length < 3) return setError("Masukkan kode posmu ya ♡");
    setError("");
    checkout.mutate();
  };

  return (
    <div className="pt-8">
      <h1 className="font-display text-3xl font-semibold sm:text-4xl">
        Checkout <span className="text-[#FF9F43]">♡</span>
      </h1>
      <p className="mt-1 font-semibold text-[#6f6a5e]">Sedikit lagi, paket cantikmu siap meluncur ✿</p>

      <form onSubmit={submit} className="mt-6 grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <section className="rounded-[28px] bg-white p-6 ring-1 ring-[#f3e7c3]">
            <h2 className="font-display text-xl font-semibold">1. Info Pengiriman</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {field("Nama lengkap", "name", { placeholder: "Nama kamu", autoComplete: "name" })}
              {field("Email", "email", { type: "email", placeholder: "email@kamu.com", autoComplete: "email" })}
              {field("Nomor telepon / WhatsApp", "phone", { type: "tel", placeholder: "08xxxxxxxxxx", autoComplete: "tel" })}
              {field("Kota", "city", { placeholder: "Jakarta", autoComplete: "address-level2" })}
              <div className="sm:col-span-2">
                {field("Alamat lengkap", "address", {
                  placeholder: "Jalan, nomor rumah, RT/RW, kelurahan, kecamatan",
                  autoComplete: "street-address",
                })}
              </div>
              {field("Kode pos", "postal", { placeholder: "10110", autoComplete: "postal-code" })}
            </div>
          </section>

          <section className="rounded-[28px] bg-white p-6 ring-1 ring-[#f3e7c3]">
            <h2 className="font-display text-xl font-semibold">2. Metode Pembayaran</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Metode pembayaran">
              {PAYMENT_METHODS.map((m) => {
                const Icon = m.icon;
                const selected = paymentMethod === m.value;
                return (
                  <button
                    key={m.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setPaymentMethod(m.value)}
                    className={`flex items-center gap-3 rounded-2xl p-4 text-left ring-2 transition ${
                      selected ? "bg-[#FFF6D6] ring-[#FF9F43]" : "bg-white ring-[#f0e3bd] hover:ring-[#FF9F43]/60"
                    }`}
                  >
                    <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${selected ? "bg-[#FF9F43] text-white" : "bg-[#E3F2FB] text-[#2c5a75]"}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="font-display block font-semibold">{m.label}</span>
                      <span className="block text-xs font-bold text-[#6f6a5e]">{m.hint}</span>
                    </span>
                    {selected && <Check className="ml-auto h-5 w-5 shrink-0 text-[#e87f1e]" />}
                  </button>
                );
              })}
            </div>
          </section>

          {error && (
            <p role="alert" className="rounded-2xl bg-[#FDE7EF] px-4 py-3 font-bold text-[#a33b5e]">
              {error}
            </p>
          )}
        </div>

        <div className="space-y-4">
          <section className="rounded-[28px] bg-white p-6 ring-1 ring-[#f3e7c3]">
            <h2 className="font-display text-xl font-semibold">Isi Paketmu</h2>
            <ul className="mt-4 space-y-3">
              {data.cart.map((item) => {
                const p = data.products.find((prod) => prod.id === item.productId);
                if (!p) return null;
                return (
                  <li key={item.id} className="flex items-center gap-3">
                    <img src={IMAGES[p.image]} alt="" className="h-14 w-12 rounded-xl object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-sm font-semibold">{p.name}</p>
                      <p className="text-xs font-bold text-[#6f6a5e]">
                        {item.size} · {item.color} · x{item.qty}
                      </p>
                    </div>
                    <p className="text-sm font-black text-[#e87f1e]">{formatIDR(p.price * item.qty)}</p>
                  </li>
                );
              })}
            </ul>
          </section>
          <OrderSummary data={data} promoCode={promoCode} setPromoCode={setPromoCode}>
            <button
              type="submit"
              disabled={checkout.isPending}
              className="mt-5 w-full rounded-full bg-[#FF9F43] py-3.5 font-display text-base font-semibold text-white shadow-[0_6px_18px_rgba(255,159,67,0.5)] transition hover:bg-[#f08a26] active:scale-95 disabled:opacity-60"
            >
              {checkout.isPending ? "Membuat pesananmu…" : "Buat Pesanan ♡"}
            </button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs font-bold text-[#6f6a5e]">
              <ShieldCheck className="h-4 w-4 text-[#2e7d4f]" /> Data dan pembayaranmu aman bersama kami
            </p>
          </OrderSummary>
        </div>
      </form>
    </div>
  );
}

function SuccessPage({ order, h }: { order: Order; h: Handlers }) {
  return (
    <div className="pt-10">
      <div className="mx-auto max-w-2xl rounded-[28px] bg-white p-6 text-center ring-1 ring-[#f3e7c3] sm:p-10">
        <SallyBunny className="floaty mx-auto h-36 w-auto" />
        <h1 className="font-display mt-3 text-3xl font-semibold">Pesananmu Diterima! ♡</h1>
        <p className="mx-auto mt-2 max-w-md font-semibold text-[#6f6a5e]">
          Terima kasih sudah belanja di Sal Pretty Things, {order.name.split(" ")[0]}. Sally Bunny sedang
          menyiapkan paket cantikmu dengan penuh cinta.
        </p>
        <div className="mx-auto mt-6 max-w-sm rounded-3xl bg-[#FFF6D6] px-6 py-5 ring-1 ring-[#f0e3bd]">
          <p className="text-xs font-black uppercase tracking-wider text-[#6f6a5e]">Kode Pesanan</p>
          <p className="font-display mt-1 text-3xl font-semibold tracking-wide text-[#e87f1e]">{order.code}</p>
          <p className="mt-1 text-sm font-bold text-[#6f6a5e]">
            Total {formatIDR(order.total)} · {order.items.reduce((s, i) => s + i.qty, 0)} item
          </p>
          <p className="mt-1 text-sm font-bold text-[#6f6a5e]">
            Dikirim ke {order.city} {order.postal}
          </p>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => h.go({ name: "tracking", code: order.code, email: order.email })}
            className="rounded-full bg-[#FF9F43] px-6 py-3 font-display font-semibold text-white shadow-[0_6px_18px_rgba(255,159,67,0.5)] transition hover:bg-[#f08a26] active:scale-95"
          >
            Lacak Pesanan
          </button>
          <button
            type="button"
            onClick={() => h.go({ name: "shop", filter: "all" })}
            className="rounded-full bg-white px-6 py-3 font-display font-semibold ring-2 ring-[#A8D8F0] transition hover:bg-[#E3F2FB] active:scale-95"
          >
            Belanja Lagi
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------- Akun ------------------------------------ */

function AccountPage({ data, h }: { data: Store; h: Handlers }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<Profile>({ ...data.profile });
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setForm({ ...data.profile });
  }, [data.profile]);

  const save = useMutation({
    mutationFn: () => api.saveProfile({ ...form }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["store"] });
      setSaved(true);
      h.toast("Profilmu tersimpan ♡");
    },
    onError: (e) => h.toast(e instanceof Error ? e.message : "Gagal menyimpan profil."),
  });

  const field = (label: string, key: keyof Profile, placeholder: string, type = "text") => (
    <div>
      <label htmlFor={`account-${key}`} className="text-sm font-black">
        {label}
      </label>
      <input
        {...FIELDS.saveProfile[key]}
        id={`account-${key}`}
        type={type}
        value={form[key]}
        onChange={(e) => {
          setForm((f) => ({ ...f, [key]: e.target.value }));
          setSaved(false);
        }}
        placeholder={placeholder}
        className="mt-1.5 h-12 w-full rounded-2xl bg-[#FFF6D6] px-4 font-semibold outline-none ring-1 ring-[#f0e3bd] placeholder:text-[#b6ad97] focus:ring-2 focus:ring-[#FF9F43]"
      />
    </div>
  );

  return (
    <div className="pt-8">
      <h1 className="font-display text-3xl font-semibold sm:text-4xl">
        Akun Saya <span className="text-[#FF9F43]">♡</span>
      </h1>
      <p className="mt-1 font-semibold text-[#6f6a5e]">
        {data.profile.name
          ? `Halo, ${data.profile.name.split(" ")[0]}! Senang melihatmu lagi ✿`
          : "Simpan datamu biar checkout berikutnya lebih cepat"}
      </p>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-[28px] bg-white p-6 ring-1 ring-[#f3e7c3]">
          <div className="flex items-center gap-4">
            <SallyBunny className="h-20 w-auto" />
            <div>
              <h2 className="font-display text-xl font-semibold">Profil & Alamat</h2>
              <p className="text-sm font-semibold text-[#6f6a5e]">
                Dipakai untuk mengisi checkout secara otomatis.
              </p>
            </div>
          </div>
          <form
            className="mt-5 grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            {field("Nama lengkap", "name", "Nama kamu")}
            {field("Email", "email", "email@kamu.com", "email")}
            {field("Nomor telepon / WhatsApp", "phone", "08xxxxxxxxxx", "tel")}
            {field("Kota", "city", "Jakarta")}
            <div className="sm:col-span-2">
              {field("Alamat lengkap", "address", "Jalan, nomor rumah, RT/RW, kelurahan, kecamatan")}
            </div>
            {field("Kode pos", "postal", "10110")}
            <div className="flex items-end">
              <button
                type="submit"
                disabled={save.isPending}
                className="w-full rounded-full bg-[#FF9F43] py-3 font-display font-semibold text-white shadow-[0_6px_18px_rgba(255,159,67,0.5)] transition hover:bg-[#f08a26] active:scale-95 disabled:opacity-60"
              >
                {save.isPending ? "Menyimpan…" : saved ? "Tersimpan ♡" : "Simpan Profil"}
              </button>
            </div>
          </form>
          <div className="mt-6 grid grid-cols-3 gap-3 text-center">
            <button
              type="button"
              onClick={() => h.go({ name: "wishlist" })}
              className="rounded-2xl bg-[#FDE7EF] px-2 py-4 transition hover:scale-[1.02]"
            >
              <Heart className="mx-auto h-6 w-6 text-[#a33b5e]" />
              <p className="font-display mt-1 text-lg font-semibold">{data.wishlist.length}</p>
              <p className="text-xs font-black text-[#6f6a5e]">Wishlist</p>
            </button>
            <button
              type="button"
              onClick={() => h.go({ name: "cart" })}
              className="rounded-2xl bg-[#FFF6D6] px-2 py-4 transition hover:scale-[1.02]"
            >
              <ShoppingBag className="mx-auto h-6 w-6 text-[#e87f1e]" />
              <p className="font-display mt-1 text-lg font-semibold">
                {data.cart.reduce((s, i) => s + i.qty, 0)}
              </p>
              <p className="text-xs font-black text-[#6f6a5e]">Di Keranjang</p>
            </button>
            <button
              type="button"
              onClick={() => h.go({ name: "tracking" })}
              className="rounded-2xl bg-[#E3F2FB] px-2 py-4 transition hover:scale-[1.02]"
            >
              <Package className="mx-auto h-6 w-6 text-[#2c5a75]" />
              <p className="font-display mt-1 text-lg font-semibold">{data.orders.length}</p>
              <p className="text-xs font-black text-[#6f6a5e]">Pesanan</p>
            </button>
          </div>
        </section>

        <section className="rounded-[28px] bg-white p-6 ring-1 ring-[#f3e7c3]">
          <h2 className="font-display text-xl font-semibold">Riwayat Pesanan</h2>
          {data.orders.length === 0 ? (
            <div className="mt-4 text-center">
              <SallyBunny className="mx-auto h-24 w-auto opacity-90" />
              <p className="mt-2 font-semibold text-[#6f6a5e]">
                Belum ada pesanan. Pesanan pertamamu dapat diskon 10% lho ♡
              </p>
              <button
                type="button"
                onClick={() => h.go({ name: "shop", filter: "best" })}
                className="mt-4 rounded-full bg-[#FF9F43] px-5 py-2.5 font-display font-semibold text-white transition hover:bg-[#f08a26] active:scale-95"
              >
                Lihat Terlaris
              </button>
            </div>
          ) : (
            <ul className="mt-4 space-y-3">
              {data.orders.map((o) => (
                <li key={o.code} className="rounded-2xl bg-[#FFF6D6] p-4 ring-1 ring-[#f0e3bd]">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display font-semibold">{o.code}</p>
                    <span className="rounded-full bg-[#A8D8F0] px-2.5 py-0.5 text-[11px] font-black text-[#17455e]">
                      {orderStage(o.status).label}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-[#6f6a5e]">
                    {new Date(o.createdAt).toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}{" "}
                    · {o.items.reduce((s, i) => s + i.qty, 0)} item · {formatIDR(o.total)}
                  </p>
                  <button
                    type="button"
                    onClick={() => h.go({ name: "tracking", code: o.code, email: o.email })}
                    className="mt-2 text-sm font-black text-[#e87f1e] hover:underline"
                  >
                    Lacak pesanan ini →
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-[28px] bg-[#E3F2FB] px-6 py-5">
        <SallyBunny className="h-14 w-auto" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-semibold text-[#17455e]">Pemilik toko?</p>
          <p className="text-sm font-semibold text-[#2c5a75]">
            Masuk ke halaman admin untuk mengelola pesanan, produk, dan pelanggan.
          </p>
        </div>
        <button
          type="button"
          onClick={() => h.go({ name: "admin" })}
          className="rounded-full bg-[#FF9F43] px-6 py-3 font-display font-semibold text-white shadow-[0_6px_18px_rgba(255,159,67,0.5)] transition hover:bg-[#f08a26] active:scale-95"
        >
          Masuk Admin
        </button>
      </div>
    </div>
  );
}

/* ------------------------------ Lacak Pesanan ------------------------------- */

function orderStage(status: Order["status"]): { step: number; label: string } {
  switch (status) {
    case "selesai":
      return { step: 3, label: "Selesai" };
    case "dikirim":
      return { step: 2, label: "Dikirim" };
    case "dikemas":
      return { step: 1, label: "Dikemas" };
    case "dibatalkan":
      return { step: -1, label: "Dibatalkan" };
    default:
      return { step: 0, label: "Diproses" };
  }
}

function TrackingPage({
  h,
  initialCode,
  initialEmail,
}: {
  h: Handlers;
  initialCode: string;
  initialEmail: string;
}) {
  const [code, setCode] = useState(initialCode);
  const [email, setEmail] = useState(initialEmail);
  const [order, setOrder] = useState<Order | null>(null);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");

  const track = useMutation({
    mutationFn: () => api.trackOrder({ code: code.trim(), email: email.trim() }),
    onSuccess: (res) => {
      setOrder(res.order);
      setSearched(true);
      setError("");
    },
    onError: (e) => {
      setError(e instanceof Error ? e.message : "Pelacakan gagal. Coba lagi ya.");
      setSearched(false);
    },
  });

  useEffect(() => {
    if (initialCode && initialEmail) track.mutate();
    // jalankan sekali saat datang dari halaman sukses/akun
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const steps = [
    { label: "Pesanan Diterima", hint: "Kami menerima pesananmu", icon: Package },
    { label: "Sedang Dikemas", hint: "Sally Bunny membungkus paketmu", icon: Sparkles },
    { label: "Dalam Pengiriman", hint: "Paket meluncur ke alamatmu", icon: Truck },
    { label: "Terkirim", hint: "Selamat memakai hal cantik barumu!", icon: PackageCheck },
  ];
  const stage = order ? orderStage(order.status) : null;

  return (
    <div className="pt-8">
      <h1 className="font-display text-3xl font-semibold sm:text-4xl">
        Lacak Pesanan <span className="text-[#FF9F43]">♡</span>
      </h1>
      <p className="mt-1 font-semibold text-[#6f6a5e]">
        Masukkan kode pesanan dan email yang kamu pakai saat checkout
      </p>

      <form
        className="mt-6 grid gap-4 rounded-[28px] bg-white p-6 ring-1 ring-[#f3e7c3] sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          if (!code.trim()) return setError("Masukkan kode pesananmu ya ♡");
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
            return setError("Masukkan email yang kamu pakai saat memesan ya ♡");
          setError("");
          track.mutate();
        }}
      >
        <div>
          <label htmlFor="track-code" className="text-sm font-black">Kode pesanan</label>
          <input
            {...FIELDS.trackOrder.code}
            id="track-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="SPT-XXXXXX"
            className="mt-1.5 h-12 w-full rounded-2xl bg-[#FFF6D6] px-4 font-bold uppercase outline-none ring-1 ring-[#f0e3bd] placeholder:text-[#b6ad97] focus:ring-2 focus:ring-[#FF9F43]"
          />
        </div>
        <div>
          <label htmlFor="track-email" className="text-sm font-black">Email</label>
          <input
            {...FIELDS.trackOrder.email}
            id="track-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@kamu.com"
            className="mt-1.5 h-12 w-full rounded-2xl bg-[#FFF6D6] px-4 font-semibold outline-none ring-1 ring-[#f0e3bd] placeholder:text-[#b6ad97] focus:ring-2 focus:ring-[#FF9F43]"
          />
        </div>
        <button
          type="submit"
          disabled={track.isPending}
          className="h-12 rounded-full bg-[#FF9F43] px-7 font-display font-semibold text-white shadow-[0_6px_18px_rgba(255,159,67,0.5)] transition hover:bg-[#f08a26] active:scale-95 disabled:opacity-60"
        >
          {track.isPending ? "Mencari…" : "Lacak"}
        </button>
        {error && (
          <p role="alert" className="rounded-2xl bg-[#FDE7EF] px-4 py-3 font-bold text-[#a33b5e] sm:col-span-3">
            {error}
          </p>
        )}
      </form>

      {searched && !order && (
        <EmptyState
          title="Pesanan tidak ditemukan"
          message="Periksa lagi kode pesanan dan emailmu ya. Kode ada di halaman konfirmasi setelah checkout ♡"
          actionLabel="Hubungi Kami"
          onAction={() => h.go({ name: "contact" })}
        />
      )}

      {order && stage && (
        <section className="mt-6 rounded-[28px] bg-white p-6 ring-1 ring-[#f3e7c3] sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold">{order.code}</h2>
              <p className="text-sm font-semibold text-[#6f6a5e]">
                Dipesan{" "}
                {new Date(order.createdAt).toLocaleString("id-ID", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}{" "}
                · untuk {order.name} di {order.city}
              </p>
            </div>
            <span className="rounded-full bg-[#A8D8F0] px-4 py-1.5 font-display font-semibold text-[#17455e]">
              {stage.label}
            </span>
          </div>

          <ol className="mt-8 grid gap-6 sm:grid-cols-4 sm:gap-2">
            {steps.map((s, i) => {
              const Icon = s.icon;
              const done = i <= stage.step;
              return (
                <li key={s.label} className="relative flex gap-4 sm:flex-col sm:items-center sm:text-center">
                  {i < steps.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-6 top-12 h-[calc(100%-2rem)] w-1 rounded-full sm:left-[calc(50%+2rem)] sm:top-6 sm:h-1 sm:w-[calc(100%-4rem)] ${
                        i < stage.step ? "bg-[#FF9F43]" : "bg-[#f0e3bd]"
                      }`}
                    />
                  )}
                  <span
                    className={`relative z-10 flex h-12 w-12 shrink-0 items-center justify-center rounded-full ring-4 ring-white ${
                      done ? "bg-[#FF9F43] text-white" : "bg-[#FFF6D6] text-[#b6ad97]"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span>
                    <span className={`font-display block font-semibold ${done ? "" : "text-[#b6ad97]"}`}>
                      {s.label}
                    </span>
                    <span className="block text-xs font-bold text-[#6f6a5e]">{s.hint}</span>
                  </span>
                </li>
              );
            })}
          </ol>

          <div className="mt-8 border-t border-dashed border-[#f0e3bd] pt-5">
            <h3 className="font-display text-lg font-semibold">Isi Paket</h3>
            <ul className="mt-3 space-y-2.5">
              {order.items.map((item, i) => (
                <li key={i} className="flex items-center justify-between gap-3 text-sm font-bold">
                  <span>
                    {item.productName}{" "}
                    <span className="font-semibold text-[#6f6a5e]">
                      ({item.size} · {item.color}) x{item.qty}
                    </span>
                  </span>
                  <span className="text-[#e87f1e]">{formatIDR(item.unitPrice * item.qty)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1.5 text-sm font-bold text-[#4c4636]">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatIDR(order.subtotal)}</dd></div>
              {order.discount > 0 && (
                <div className="flex justify-between text-[#2e7d4f]"><dt>Diskon</dt><dd>-{formatIDR(order.discount)}</dd></div>
              )}
              <div className="flex justify-between">
                <dt>Ongkos kirim</dt>
                <dd>{order.shipping === 0 ? "Gratis" : formatIDR(order.shipping)}</dd>
              </div>
              <div className="flex justify-between font-display text-base font-semibold text-[#222222]">
                <dt>Total</dt>
                <dd className="text-[#e87f1e]">{formatIDR(order.total)}</dd>
              </div>
            </dl>
            <p className="mt-4 text-sm font-semibold text-[#6f6a5e]">
              Dikirim ke: {order.address}, {order.city} {order.postal} · {order.phone}
            </p>
          </div>
        </section>
      )}
    </div>
  );
}

/* ------------------------- Tentang, Kontak, FAQ ----------------------------- */

function AboutPage({ h }: { h: Handlers }) {
  const values = [
    { icon: Heart, title: "Dibuat dengan Cinta", text: "Setiap potong dipilih satu per satu, seperti memilih hadiah untuk sahabat sendiri." },
    { icon: Sparkles, title: "Lucu tapi Nyaman", text: "Gaya kawaii dan Korea yang tetap enak dipakai kuliah, kerja, dan jalan-jalan seharian." },
    { icon: ShieldCheck, title: "Harga Jujur", text: "Kualitas butik dengan harga ramah kantong pelajar dan mahasiswa. Tanpa drama." },
  ];
  return (
    <div className="pt-8">
      <section className="relative overflow-hidden rounded-[28px] bg-white p-6 text-center ring-1 ring-[#f3e7c3] sm:p-12">
        <div className="pointer-events-none absolute -left-14 -top-14 h-48 w-48 rounded-full bg-[#A8D8F0]/50" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-16 -right-10 h-48 w-48 rounded-full bg-[#FFF0B8]" aria-hidden="true" />
        <div className="relative">
          <SallyBunny className="floaty mx-auto h-44 w-auto" />
          <h1 className="font-display mt-3 text-3xl font-semibold sm:text-4xl">
            Selamat Datang di Dunia Kecil Kami! <span className="text-[#FF9F43]">♡</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl font-semibold leading-relaxed text-[#4c4636]">
            Sal Pretty Things adalah tujuan kecilmu untuk fashion yang lucu, kasual, dan feminin.
            Terinspirasi butik-butik Korea, moodboard Pinterest berwarna pastel, dan ilustrasi kelinci
            sederhana, kami percaya outfit yang manis bisa mengubah hari biasa menjadi hari yang cantik.
          </p>
          <p className="mx-auto mt-3 max-w-2xl font-semibold leading-relaxed text-[#4c4636]">
            Kenalkan <span className="font-black text-[#e87f1e]">Sally Bunny</span> — maskot kelinci
            orisinal kami bertelinga panjang, bermata titik, berpipi bulat, dan selalu memakai pita
            oranye kesayangannya. Sally menemani setiap paket yang kami kirim, membawa sedikit keceriaan
            ke depan pintumu.
          </p>
          <p className="font-display mt-5 text-xl font-semibold text-[#e87f1e]">
            “Pretty Things for Pretty Days.”
          </p>
          <button
            type="button"
            onClick={() => h.go({ name: "shop", filter: "all" })}
            className="mt-6 rounded-full bg-[#FF9F43] px-8 py-3.5 font-display font-semibold text-white shadow-[0_6px_18px_rgba(255,159,67,0.5)] transition hover:bg-[#f08a26] active:scale-95"
          >
            Mulai Belanja
          </button>
        </div>
      </section>

      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        {values.map((v) => {
          const Icon = v.icon;
          return (
            <article key={v.title} className="rounded-[28px] bg-white p-6 text-center ring-1 ring-[#f3e7c3]">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF6D6]">
                <Icon className="h-7 w-7 text-[#e87f1e]" />
              </span>
              <h2 className="font-display mt-3 text-lg font-semibold">{v.title}</h2>
              <p className="mt-1.5 text-sm font-semibold leading-relaxed text-[#6f6a5e]">{v.text}</p>
            </article>
          );
        })}
      </section>

      <section className="mt-8 grid items-center gap-6 overflow-hidden rounded-[28px] bg-[#E3F2FB] p-6 sm:p-10 lg:grid-cols-2">
        <img
          src={IMAGES.hero}
          alt="Gaya pastel Sal Pretty Things"
          className="aspect-[4/3] w-full rounded-[24px] object-cover"
          loading="lazy"
        />
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#17455e] sm:text-3xl">
            Untuk Remaja, Mahasiswa & Jiwa Muda ✿
          </h2>
          <p className="mt-3 font-semibold leading-relaxed text-[#2c5a75]">
            Koleksi kami dirancang untuk kamu yang menyukai gaya lucu, kasual, trendi, dan feminin —
            dari blus balon untuk kencan kopi, hoodie awan untuk kelas pagi, sampai sneakers
            marshmallow untuk jalan-jalan akhir pekan.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => h.go({ name: "shop", filter: "new" })}
              className="rounded-full bg-[#FF9F43] px-6 py-3 font-display font-semibold text-white transition hover:bg-[#f08a26] active:scale-95"
            >
              Lihat yang Terbaru
            </button>
            <button
              type="button"
              onClick={() => h.go({ name: "contact" })}
              className="rounded-full bg-white px-6 py-3 font-display font-semibold text-[#17455e] transition hover:bg-[#FFF6D6] active:scale-95"
            >
              Sapa Kami
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function ContactPage({ h }: { h: Handlers }) {
  const [form, setForm] = useState({ name: "", email: "", subject: "", body: "" });
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const send = useMutation({
    mutationFn: () => api.sendMessage({ ...form }),
    onSuccess: () => {
      setSent(true);
      setForm({ name: "", email: "", subject: "", body: "" });
      h.toast("Pesanmu terkirim. Terima kasih ♡");
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Pesan gagal terkirim. Coba lagi ya."),
  });

  const inputCls =
    "mt-1.5 w-full rounded-2xl bg-[#FFF6D6] px-4 font-semibold outline-none ring-1 ring-[#f0e3bd] placeholder:text-[#b6ad97] focus:ring-2 focus:ring-[#FF9F43]";

  return (
    <div className="pt-8">
      <h1 className="font-display text-3xl font-semibold sm:text-4xl">
        Hubungi Kami <span className="text-[#FF9F43]">♡</span>
      </h1>
      <p className="mt-1 font-semibold text-[#6f6a5e]">
        Ada pertanyaan soal ukuran, pesanan, atau sekadar mau bilang hai? Sally Bunny siap mendengar ✿
      </p>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_1.5fr]">
        <section className="space-y-4">
          {[
            { icon: Mail, title: "Email", lines: ["halo@salprettythings.id", "Dibalas maks. 1×24 jam kerja"] },
            { icon: Phone, title: "WhatsApp", lines: ["+62 812-3456-7890", "Senin–Sabtu, 09.00–18.00 WIB"] },
            { icon: MapPin, title: "Toko Kecil Kami", lines: ["Jakarta, Indonesia", "Pengiriman ke seluruh Indonesia"] },
          ].map((c) => {
            const Icon = c.icon;
            return (
              <article key={c.title} className="flex gap-4 rounded-[28px] bg-white p-5 ring-1 ring-[#f3e7c3]">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E3F2FB]">
                  <Icon className="h-6 w-6 text-[#2c5a75]" />
                </span>
                <div>
                  <h2 className="font-display font-semibold">{c.title}</h2>
                  {c.lines.map((l) => (
                    <p key={l} className="text-sm font-semibold text-[#6f6a5e]">{l}</p>
                  ))}
                </div>
              </article>
            );
          })}
          <div className="rounded-[28px] bg-[#FFF0B8] p-5 text-center ring-1 ring-[#f0e3bd]">
            <SallyBunny className="mx-auto h-28 w-auto" />
            <p className="font-display mt-2 font-semibold">Sally membalas dengan senyum, selalu ♡</p>
          </div>
        </section>

        <section className="rounded-[28px] bg-white p-6 ring-1 ring-[#f3e7c3]">
          {sent ? (
            <div className="py-8 text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E3F2FB]">
                <Check className="h-8 w-8 text-[#2c5a75]" />
              </span>
              <h2 className="font-display mt-4 text-2xl font-semibold">Pesan Terkirim! ♡</h2>
              <p className="mx-auto mt-2 max-w-sm font-semibold text-[#6f6a5e]">
                Terima kasih sudah menghubungi kami. Tim kecil kami akan membalas ke emailmu secepatnya.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="mt-5 rounded-full bg-[#FF9F43] px-6 py-3 font-display font-semibold text-white transition hover:bg-[#f08a26] active:scale-95"
              >
                Kirim Pesan Lain
              </button>
            </div>
          ) : (
            <form
              className="grid gap-4 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!form.name.trim()) return setError("Kasih tahu namamu ya ♡");
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
                  return setError("Masukkan alamat email yang valid ya ♡");
                if (!form.subject.trim()) return setError("Tambahkan subjek pesan ya ♡");
                if (!form.body.trim()) return setError("Tulis pesanmu ya ♡");
                setError("");
                send.mutate();
              }}
            >
              <div>
                <label htmlFor="contact-name" className="text-sm font-black">Nama</label>
                <input
                  {...FIELDS.sendMessage.name}
                  id="contact-name"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Nama kamu"
                  className={`${inputCls} h-12`}
                />
              </div>
              <div>
                <label htmlFor="contact-email" className="text-sm font-black">Email</label>
                <input
                  {...FIELDS.sendMessage.email}
                  id="contact-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="email@kamu.com"
                  className={`${inputCls} h-12`}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="contact-subject" className="text-sm font-black">Subjek</label>
                <input
                  {...FIELDS.sendMessage.subject}
                  id="contact-subject"
                  value={form.subject}
                  onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
                  placeholder="Mis. Tanya ukuran rok plisket"
                  className={`${inputCls} h-12`}
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="contact-body" className="text-sm font-black">Pesan</label>
                <textarea
                  {...FIELDS.sendMessage.body}
                  id="contact-body"
                  value={form.body}
                  onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
                  placeholder="Tulis pesanmu di sini…"
                  rows={5}
                  className={`${inputCls} py-3`}
                />
              </div>
              {error && (
                <p role="alert" className="rounded-2xl bg-[#FDE7EF] px-4 py-3 font-bold text-[#a33b5e] sm:col-span-2">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={send.isPending}
                className="rounded-full bg-[#FF9F43] py-3.5 font-display text-base font-semibold text-white shadow-[0_6px_18px_rgba(255,159,67,0.5)] transition hover:bg-[#f08a26] active:scale-95 disabled:opacity-60 sm:col-span-2"
              >
                {send.isPending ? "Mengirim…" : "Kirim Pesan ♡"}
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}

function FaqPage({ h }: { h: Handlers }) {
  const faqs = [
    {
      q: "Bagaimana cara mendapatkan diskon 10% pesanan pertama?",
      a: "Gampang! Masukkan kode PRETTY10 di kolom kode promo saat checkout, diskon 10% langsung diterapkan ke subtotal pesananmu.",
    },
    {
      q: "Berapa ongkos kirimnya?",
      a: "Ongkos kirim flat Rp15.000 ke seluruh Indonesia, dan gratis untuk pesanan dengan total belanja (setelah diskon) Rp300.000 ke atas.",
    },
    {
      q: "Berapa lama pesanan saya sampai?",
      a: "Pesanan dikemas dalam 1×24 jam. Pengiriman umumnya 1–3 hari kerja untuk Jabodetabek dan 2–5 hari kerja untuk kota lain di Indonesia. Kamu bisa memantau statusnya di halaman Lacak Pesanan.",
    },
    {
      q: "Metode pembayaran apa saja yang diterima?",
      a: "Kami menerima transfer bank (BCA, Mandiri, BRI, BNI), e-wallet (OVO, DANA, GoPay, ShopeePay), kartu kredit/debit, dan bayar di tempat (COD).",
    },
    {
      q: "Bisakah saya menukar ukuran atau mengembalikan produk?",
      a: "Bisa! Kamu punya waktu 14 hari sejak paket diterima untuk menukar ukuran atau retur, selama produk belum dipakai dan labelnya masih terpasang. Hubungi kami lewat halaman Hubungi Kami untuk dibantu.",
    },
    {
      q: "Bagaimana cara melacak pesanan saya?",
      a: "Buka halaman Lacak Pesanan, lalu masukkan kode pesanan (format SPT-XXXXXX) dan email yang kamu pakai saat checkout. Status paketmu akan langsung terlihat.",
    },
    {
      q: "Apakah ukuran produk sesuai standar?",
      a: "Ya, ukuran kami mengikuti standar Asia (S–XL untuk pakaian, 36–40 untuk alas kaki). Jika ragu di antara dua ukuran, kami sarankan naik satu ukuran untuk potongan yang lebih santai.",
    },
    {
      q: "Siapa Sally Bunny?",
      a: "Sally Bunny adalah maskot kelinci orisinal Sal Pretty Things — bertelinga panjang, bermata titik, berpipi bulat, dan selalu memakai pita oranye serta gaun biru muda kesayangannya. Dia yang menyambutmu di toko kecil kami!",
    },
  ];
  const [open, setOpen] = useState(0);

  return (
    <div className="pt-8">
      <h1 className="font-display text-3xl font-semibold sm:text-4xl">
        Pertanyaan yang Sering Ditanyakan <span className="text-[#FF9F43]">♡</span>
      </h1>
      <p className="mt-1 font-semibold text-[#6f6a5e]">Semua yang perlu kamu tahu sebelum belanja ✿</p>

      <div className="mx-auto mt-6 max-w-3xl space-y-3">
        {faqs.map((f, i) => {
          const isOpen = open === i;
          return (
            <article key={f.q} className="overflow-hidden rounded-[24px] bg-white ring-1 ring-[#f3e7c3]">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpen(isOpen ? -1 : i)}
                className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
              >
                <span className="font-display font-semibold">{f.q}</span>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-[#e87f1e] transition-transform ${isOpen ? "rotate-180" : ""}`}
                />
              </button>
              {isOpen && (
                <p className="px-5 pb-5 font-semibold leading-relaxed text-[#4c4636]">{f.a}</p>
              )}
            </article>
          );
        })}
      </div>

      <div className="mx-auto mt-8 flex max-w-3xl flex-col items-center rounded-[28px] bg-[#E3F2FB] px-6 py-8 text-center">
        <SallyBunny className="h-24 w-auto" />
        <h2 className="font-display mt-2 text-2xl font-semibold text-[#17455e]">Masih ada pertanyaan?</h2>
        <p className="mt-1 font-semibold text-[#2c5a75]">Tim kecil kami siap membantu dengan senyum ♡</p>
        <button
          type="button"
          onClick={() => h.go({ name: "contact" })}
          className="mt-4 rounded-full bg-[#FF9F43] px-6 py-3 font-display font-semibold text-white transition hover:bg-[#f08a26] active:scale-95"
        >
          Hubungi Kami
        </button>
      </div>
    </div>
  );
}
