import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronDown,
  Eye,
  EyeOff,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Package,
  Pencil,
  Phone,
  Plus,
  RotateCcw,
  Search,
  Settings,
  ShoppingBag,
  Store,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { api } from "./api";
import {
  CATEGORY_LABELS,
  IMAGES,
  ORDER_STATUSES,
  PAYMENT_LABELS,
  SallyBunny,
  formatIDR,
  orderStatusMeta,
  type OrderStatus,
} from "./ui";

type Dashboard = Awaited<ReturnType<typeof api.adminDashboard>>;
type AdminProduct = Dashboard["products"][number];
type AdminOrder = Dashboard["orders"][number];
type Tab = "ringkasan" | "pesanan" | "produk" | "pelanggan" | "pesan" | "pengaturan";

const TOKEN_KEY = "spt-admin-token";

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

const inputCls =
  "mt-1.5 h-12 w-full rounded-2xl bg-[#FFF6D6] px-4 font-semibold outline-none ring-1 ring-[#f0e3bd] placeholder:text-[#b6ad97] focus:ring-2 focus:ring-[#FF9F43]";
const labelCls = "text-sm font-black";
const primaryBtn =
  "rounded-full bg-[#FF9F43] px-6 py-3 font-display font-semibold text-white shadow-[0_6px_18px_rgba(255,159,67,0.5)] transition hover:bg-[#f08a26] active:scale-95 disabled:opacity-60";
const ghostBtn =
  "rounded-full bg-white px-4 py-2 text-sm font-black ring-1 ring-[#f0e3bd] transition hover:bg-[#FFF0B8] disabled:opacity-60";

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

function fmtDateTime(iso: string): string {
  return new Date(iso).toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function StatusChip({ status }: { status: string }) {
  const meta = orderStatusMeta(status);
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-black ${meta.chip}`}>
      {meta.label}
    </span>
  );
}

function SearchBox({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2 rounded-full bg-white px-4 ring-1 ring-[#f0e3bd] focus-within:ring-2 focus-within:ring-[#FF9F43]">
      <Search className="h-5 w-5 shrink-0 text-[#e87f1e]" />
      <label htmlFor={label} className="sr-only">
        {placeholder}
      </label>
      <input
        id={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-11 w-full bg-transparent font-semibold outline-none placeholder:text-[#b6ad97]"
      />
      {value && (
        <button
          type="button"
          aria-label="Hapus pencarian"
          onClick={() => onChange("")}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full hover:bg-[#FFF0B8]"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

function EmptyNote({ title, message }: { title: string; message: string }) {
  return (
    <div className="mt-6 flex flex-col items-center rounded-[28px] bg-white px-6 py-10 text-center ring-1 ring-[#f3e7c3]">
      <SallyBunny className="h-24 w-auto opacity-90" />
      <h3 className="font-display mt-2 text-xl font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm font-semibold text-[#6f6a5e]">{message}</p>
    </div>
  );
}

/* ------------------------------ Halaman admin ------------------------------- */

export function AdminPage({ toast, goHome }: { toast: (m: string) => void; goHome: () => void }) {
  const queryClient = useQueryClient();
  const [token, setTokenState] = useState<string>(() => readToken());
  const [tab, setTab] = useState<Tab>("ringkasan");
  const [orderFilter, setOrderFilter] = useState<string>("semua");

  const setToken = (next: string) => {
    storeToken(next);
    setTokenState(next);
  };

  const status = useQuery({
    queryKey: ["admin-status", token],
    queryFn: () => api.adminStatus({ token }),
  });

  useEffect(() => {
    if (status.data?.configured && !status.data.authenticated && token) {
      setToken("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status.data, token]);

  const authenticated = Boolean(status.data?.authenticated);
  const dashboard = useQuery({
    queryKey: ["admin-dashboard", token],
    queryFn: () => api.adminDashboard({ token }),
    enabled: authenticated,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    queryClient.invalidateQueries({ queryKey: ["store"] });
  };

  const logout = useMutation({
    mutationFn: () => api.adminLogout({ token }),
    onSettled: () => {
      setToken("");
      setTab("ringkasan");
      toast("Sampai jumpa! Kamu sudah keluar dari halaman admin ♡");
    },
  });

  if (status.isPending) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <SallyBunny className="floaty h-32 w-auto" />
        <p className="font-display text-xl font-semibold">Membuka halaman admin…</p>
      </div>
    );
  }

  if (status.error || !status.data) {
    return (
      <div className="flex flex-col items-center gap-4 py-20 text-center">
        <SallyBunny className="h-28 w-auto" />
        <p className="font-display text-xl font-semibold">Halaman admin belum bisa dibuka.</p>
        <button type="button" onClick={() => status.refetch()} className={primaryBtn}>
          Coba Lagi
        </button>
      </div>
    );
  }

  if (!status.data.configured) {
    return <AuthForm mode="setup" toast={toast} onSignedIn={setToken} />;
  }
  if (!authenticated) {
    return <AuthForm mode="login" toast={toast} onSignedIn={setToken} />;
  }

  const data = dashboard.data;
  const tabs: { key: Tab; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { key: "ringkasan", label: "Ringkasan", icon: LayoutDashboard },
    { key: "pesanan", label: "Pesanan", icon: Package, badge: data?.stats.pendingOrders },
    { key: "produk", label: "Produk", icon: ShoppingBag },
    { key: "pelanggan", label: "Pelanggan", icon: Users },
    { key: "pesan", label: "Pesan", icon: Mail, badge: data?.stats.unreadMessages },
    { key: "pengaturan", label: "Pengaturan", icon: Settings },
  ];

  return (
    <div className="pt-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <SallyBunny className="h-16 w-auto shrink-0" />
          <div className="min-w-0">
            <h1 className="font-display text-3xl font-semibold sm:text-4xl">
              Halaman Admin <span className="text-[#FF9F43]">♡</span>
            </h1>
            <p className="font-semibold text-[#6f6a5e]">
              Halo, {data?.username ?? status.data.username}! Ini ruang kendali toko kecilmu ✿
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={goHome} className={ghostBtn}>
            <span className="inline-flex items-center gap-1.5">
              <Store className="h-4 w-4 text-[#e87f1e]" /> Lihat Toko
            </span>
          </button>
          <button
            type="button"
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
            className={ghostBtn}
          >
            <span className="inline-flex items-center gap-1.5">
              <LogOut className="h-4 w-4 text-[#a33b5e]" /> Keluar
            </span>
          </button>
        </div>
      </div>

      <nav aria-label="Menu admin" className="mt-6 flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              aria-pressed={active}
              className={`relative inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-black transition ${
                active
                  ? "bg-[#FF9F43] text-white shadow-[0_4px_12px_rgba(255,159,67,0.45)]"
                  : "bg-white text-[#222222] ring-1 ring-[#f0e3bd] hover:bg-[#FFF0B8]"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
              {t.badge ? (
                <span
                  className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-black ${
                    active ? "bg-white text-[#e87f1e]" : "bg-[#FF9F43] text-white"
                  }`}
                >
                  {t.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>

      {dashboard.isPending && (
        <div className="flex flex-col items-center gap-3 py-16 text-center">
          <SallyBunny className="floaty h-24 w-auto" />
          <p className="font-display text-lg font-semibold">Memuat data tokomu…</p>
        </div>
      )}
      {dashboard.error && (
        <div className="mt-6 rounded-[28px] bg-white p-6 text-center ring-1 ring-[#f3e7c3]">
          <p className="font-display text-lg font-semibold">
            {dashboard.error instanceof Error ? dashboard.error.message : "Data admin gagal dimuat."}
          </p>
          <button
            type="button"
            className={`${primaryBtn} mt-4`}
            onClick={() => {
              setToken("");
              status.refetch();
            }}
          >
            Masuk Lagi
          </button>
        </div>
      )}

      {data && tab === "ringkasan" && (
        <OverviewTab
          data={data}
          goOrders={(filter) => {
            setOrderFilter(filter);
            setTab("pesanan");
          }}
          goTab={setTab}
        />
      )}
      {data && tab === "pesanan" && (
        <OrdersTab
          data={data}
          token={token}
          toast={toast}
          refresh={refresh}
          filter={orderFilter}
          setFilter={setOrderFilter}
        />
      )}
      {data && tab === "produk" && (
        <ProductsTab data={data} token={token} toast={toast} refresh={refresh} />
      )}
      {data && tab === "pelanggan" && <CustomersTab data={data} />}
      {data && tab === "pesan" && (
        <MessagesTab data={data} token={token} toast={toast} refresh={refresh} />
      )}
      {data && tab === "pengaturan" && (
        <SettingsTab
          key={JSON.stringify(data.settings)}
          data={data}
          token={token}
          toast={toast}
          refresh={refresh}
          onTokenChange={setToken}
          onLogout={() => logout.mutate()}
        />
      )}
    </div>
  );
}

/* --------------------------- Buat akun / masuk ------------------------------ */

function AuthForm({
  mode,
  toast,
  onSignedIn,
}: {
  mode: "setup" | "login";
  toast: (m: string) => void;
  onSignedIn: (token: string) => void;
}) {
  const [setupCode, setSetupCode] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const isSetup = mode === "setup";

  const submit = useMutation({
    mutationFn: async () =>
      isSetup
        ? await api.adminSetup({ setupCode: setupCode.trim(), username: username.trim(), password })
        : await api.adminLogin({ username: username.trim(), password }),
    onSuccess: (res) => {
      onSignedIn(res.token);
      toast(
        isSetup
          ? `Akun admin "${res.username}" berhasil dibuat. Selamat datang di halaman admin ♡`
          : `Selamat datang kembali, ${res.username} ♡`,
      );
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Gagal masuk. Coba lagi ya."),
  });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isSetup && !setupCode.trim())
      return setError("Masukkan kode penyiapan yang diberikan Muse di chat ya.");
    if (username.trim().length < 3) return setError("Nama pengguna minimal 3 karakter ya.");
    if (isSetup && password.length < 8) return setError("Kata sandi minimal 8 karakter ya.");
    if (!isSetup && !password) return setError("Masukkan kata sandimu ya.");
    if (isSetup && password !== confirm)
      return setError("Konfirmasi kata sandi belum sama. Periksa lagi ya.");
    setError("");
    submit.mutate();
  };

  const passwordInput = (
    id: string,
    label: string,
    value: string,
    onChange: (v: string) => void,
    autoComplete: string,
  ) => (
    <div>
      <label htmlFor={id} className={labelCls}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={showPassword ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="••••••••"
          className={`${inputCls} pr-12`}
        />
        <button
          type="button"
          aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
          aria-pressed={showPassword}
          onClick={() => setShowPassword((v) => !v)}
          className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/3 items-center justify-center rounded-full hover:bg-[#FFF0B8]"
        >
          {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-md pt-10">
      <div className="rounded-[28px] bg-white p-6 ring-1 ring-[#f3e7c3] sm:p-8">
        <div className="text-center">
          <SallyBunny className="floaty mx-auto h-28 w-auto" />
          <h1 className="font-display mt-2 text-3xl font-semibold">
            {isSetup ? "Buat Akun Admin" : "Masuk Admin"} <span className="text-[#FF9F43]">♡</span>
          </h1>
          <p className="mx-auto mt-2 max-w-sm font-semibold text-[#6f6a5e]">
            {isSetup
              ? "Ini pertama kalinya halaman admin dibuka. Masukkan kode penyiapan dari Muse, lalu buat nama pengguna dan kata sandi pilihanmu sendiri — akun ini yang akan kamu pakai untuk mengelola toko."
              : "Masuk dengan akun admin pemilik toko untuk melihat pesanan, produk, dan pelanggan."}
          </p>
        </div>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          {isSetup && (
            <div>
              <label htmlFor="admin-setup-code" className={labelCls}>
                Kode penyiapan
              </label>
              <input
                name="setupCode"
                id="admin-setup-code"
                type="text"
                autoComplete="one-time-code"
                value={setupCode}
                onChange={(e) => setSetupCode(e.target.value.toUpperCase())}
                placeholder="SPT-XXXX-XXXX-XXXX-XXXX"
                className={`${inputCls} uppercase`}
              />
              <p className="mt-1.5 text-xs font-bold text-[#6f6a5e]">
                Kode sekali pakai ini diberikan Muse kepadamu di chat, supaya hanya kamu yang bisa
                membuat akun admin pertama.
              </p>
            </div>
          )}
          <div>
            <label htmlFor="admin-username" className={labelCls}>
              Nama pengguna
            </label>
            <input
              name="username"
              id="admin-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={isSetup ? "misalnya: salma" : "Nama pengguna admin"}
              className={inputCls}
            />
            {isSetup && (
              <p className="mt-1.5 text-xs font-bold text-[#6f6a5e]">
                Minimal 3 karakter: huruf, angka, titik, garis bawah, atau strip.
              </p>
            )}
          </div>
          {passwordInput(
            "admin-password",
            "Kata sandi",
            password,
            setPassword,
            isSetup ? "new-password" : "current-password",
          )}
          {isSetup && (
            <>
              <p className="-mt-2 text-xs font-bold text-[#6f6a5e]">
                Minimal 8 karakter. Simpan baik-baik ya, kata sandi ini tidak bisa dilihat siapa pun.
              </p>
              {passwordInput("admin-confirm", "Ulangi kata sandi", confirm, setConfirm, "new-password")}
            </>
          )}

          {error && (
            <p role="alert" className="rounded-2xl bg-[#FDE7EF] px-4 py-3 font-bold text-[#a33b5e]">
              {error}
            </p>
          )}

          <button type="submit" disabled={submit.isPending} className={`${primaryBtn} w-full py-3.5`}>
            <span className="inline-flex items-center justify-center gap-2">
              <Lock className="h-5 w-5" />
              {submit.isPending
                ? "Sebentar ya…"
                : isSetup
                  ? "Buat Akun & Masuk"
                  : "Masuk ke Halaman Admin"}
            </span>
          </button>
          <p className="text-center text-xs font-bold text-[#6f6a5e]">
            Sesi masuk berlaku 7 hari di perangkat ini. Setelah 5 kali salah kata sandi, login dikunci
            5 menit demi keamanan.
          </p>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------- Ringkasan --------------------------------- */

function StatCard({
  label,
  value,
  hint,
  bg,
  onClick,
}: {
  label: string;
  value: string;
  hint?: string;
  bg: string;
  onClick?: () => void;
}) {
  const inner = (
    <>
      <p className="text-xs font-black uppercase tracking-wide text-[#6f6a5e]">{label}</p>
      <p className="font-display mt-1 text-2xl font-semibold leading-tight">{value}</p>
      {hint && <p className="mt-0.5 text-xs font-bold text-[#6f6a5e]">{hint}</p>}
    </>
  );
  const cls = `rounded-[24px] p-4 text-left ring-1 ring-[#f3e7c3] ${bg}`;
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} transition hover:scale-[1.02]`}>
      {inner}
    </button>
  ) : (
    <div className={cls}>{inner}</div>
  );
}

function OverviewTab({
  data,
  goOrders,
  goTab,
}: {
  data: Dashboard;
  goOrders: (filter: string) => void;
  goTab: (tab: Tab) => void;
}) {
  const { stats } = data;

  const last7 = useMemo(() => {
    const days: { key: string; label: string; revenue: number; orders: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - i);
      days.push({
        key: d.toDateString(),
        label: d.toLocaleDateString("id-ID", { weekday: "short" }),
        revenue: 0,
        orders: 0,
      });
    }
    for (const order of data.orders) {
      if (order.status === "dibatalkan") continue;
      const day = days.find((d) => d.key === new Date(order.createdAt).toDateString());
      if (day) {
        day.revenue += order.total;
        day.orders += 1;
      }
    }
    return days;
  }, [data.orders]);
  const maxRevenue = Math.max(1, ...last7.map((d) => d.revenue));

  const topProducts = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const order of data.orders) {
      if (order.status === "dibatalkan") continue;
      for (const item of order.items) {
        const existing = map.get(item.productId) ?? { name: item.productName, qty: 0, revenue: 0 };
        existing.qty += item.qty;
        existing.revenue += item.qty * item.unitPrice;
        map.set(item.productId, existing);
      }
    }
    return [...map.entries()]
      .map(([id, v]) => ({ id, ...v }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);
  }, [data.orders]);

  const statusCounts = ORDER_STATUSES.map((s) => ({
    ...s,
    count: data.orders.filter((o) => o.status === s.value).length,
  }));

  return (
    <div className="mt-6 space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Pendapatan" value={formatIDR(stats.revenue)} hint="Dari pesanan tidak dibatalkan" bg="bg-[#FFF0B8]" />
        <StatCard
          label="Total Pesanan"
          value={String(stats.orders)}
          hint={`${stats.itemsSold} item terjual`}
          bg="bg-white"
          onClick={() => goOrders("semua")}
        />
        <StatCard
          label="Perlu Diproses"
          value={String(stats.pendingOrders)}
          hint="Pesanan baru menunggu"
          bg="bg-[#FDE7EF]"
          onClick={() => goOrders("diproses")}
        />
        <StatCard
          label="Pelanggan"
          value={String(stats.customers)}
          hint="Pernah memesan"
          bg="bg-[#E3F2FB]"
          onClick={() => goTab("pelanggan")}
        />
        <StatCard
          label="Produk Aktif"
          value={`${stats.activeProducts}/${stats.totalProducts}`}
          hint="Tampil di toko"
          bg="bg-white"
          onClick={() => goTab("produk")}
        />
        <StatCard
          label="Pesan Belum Dibaca"
          value={String(stats.unreadMessages)}
          hint="Dari formulir kontak"
          bg="bg-white"
          onClick={() => goTab("pesan")}
        />
        <StatCard
          label="Pelanggan Newsletter"
          value={String(stats.newsletterSubscribers)}
          hint="Email terdaftar"
          bg="bg-white"
          onClick={() => goTab("pesan")}
        />
        <StatCard
          label="Rata-rata Pesanan"
          value={formatIDR(
            stats.orders - data.orders.filter((o) => o.status === "dibatalkan").length > 0
              ? Math.round(
                  stats.revenue /
                    (stats.orders - data.orders.filter((o) => o.status === "dibatalkan").length),
                )
              : 0,
          )}
          hint="Per pesanan"
          bg="bg-[#D8F0E0]"
        />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="min-w-0 rounded-[28px] bg-white p-6 ring-1 ring-[#f3e7c3]">
          <h2 className="font-display text-xl font-semibold">Penjualan 7 Hari Terakhir</h2>
          <p className="text-sm font-semibold text-[#6f6a5e]">
            Pendapatan harian dari pesanan yang tidak dibatalkan.
          </p>
          <div className="mt-6 flex h-40 items-end gap-2" role="img" aria-label="Grafik batang pendapatan 7 hari terakhir">
            {last7.map((day) => (
              <div key={day.key} className="flex min-w-0 flex-1 flex-col items-center gap-2">
                <span className="max-w-full truncate text-[11px] font-black text-[#e87f1e]">
                  {day.revenue > 0 ? `${Math.round(day.revenue / 1000)}rb` : ""}
                </span>
                <div
                  title={`${day.label}: ${formatIDR(day.revenue)} (${day.orders} pesanan)`}
                  className="w-full max-w-8 rounded-t-2xl bg-[#FF9F43] transition-all"
                  style={{ height: `${Math.max(4, (day.revenue / maxRevenue) * 110)}px` }}
                />
                <span className="text-xs font-black text-[#6f6a5e]">{day.label}</span>
              </div>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-2 border-t border-dashed border-[#f0e3bd] pt-4">
            {statusCounts.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => goOrders(s.value)}
                className="rounded-full bg-[#FFF6D6] px-3 py-1.5 text-xs font-black ring-1 ring-[#f0e3bd] transition hover:bg-[#FFF0B8]"
              >
                {s.label}: {s.count}
              </button>
            ))}
          </div>
        </section>

        <section className="min-w-0 rounded-[28px] bg-white p-6 ring-1 ring-[#f3e7c3]">
          <h2 className="font-display text-xl font-semibold">Produk Terlaris</h2>
          <p className="text-sm font-semibold text-[#6f6a5e]">Berdasarkan jumlah item yang terjual.</p>
          {topProducts.length === 0 ? (
            <p className="mt-5 font-semibold text-[#6f6a5e]">
              Belum ada penjualan. Produk terlarismu akan muncul di sini setelah pesanan pertama masuk ♡
            </p>
          ) : (
            <ol className="mt-4 space-y-3">
              {topProducts.map((p, i) => {
                const product = data.products.find((prod) => prod.id === p.id);
                return (
                  <li key={p.id} className="flex items-center gap-3">
                    <span className="font-display flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFF0B8] font-semibold text-[#e87f1e]">
                      {i + 1}
                    </span>
                    {product && (
                      <img src={IMAGES[product.image]} alt="" className="h-11 w-10 shrink-0 rounded-xl object-cover" />
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="font-display block truncate font-semibold">{p.name}</span>
                      <span className="block text-xs font-bold text-[#6f6a5e]">{p.qty} item terjual</span>
                    </span>
                    <span className="font-display font-semibold text-[#e87f1e]">{formatIDR(p.revenue)}</span>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>

      <section className="rounded-[28px] bg-white p-6 ring-1 ring-[#f3e7c3]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold">Pesanan Terbaru</h2>
          <button type="button" onClick={() => goOrders("semua")} className={ghostBtn}>
            Lihat Semua Pesanan
          </button>
        </div>
        {data.orders.length === 0 ? (
          <p className="mt-4 font-semibold text-[#6f6a5e]">
            Belum ada pesanan yang masuk. Begitu ada pelanggan checkout, pesanannya langsung tampil di
            sini dan di tab Pesanan ♡
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[#f6ecc9]">
            {data.orders.slice(0, 5).map((o) => (
              <li key={o.code} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3">
                <span className="font-display font-semibold">{o.code}</span>
                <StatusChip status={o.status} />
                <span className="font-semibold text-[#6f6a5e]">
                  {o.name} · {fmtDate(o.createdAt)} · {o.items.reduce((s, i) => s + i.qty, 0)} item
                </span>
                <span className="font-display ml-auto font-semibold text-[#e87f1e]">{formatIDR(o.total)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* --------------------------------- Pesanan ---------------------------------- */

function OrderCard({
  order,
  token,
  toast,
  refresh,
}: {
  order: AdminOrder;
  token: string;
  toast: (m: string) => void;
  refresh: () => void;
}) {
  const [open, setOpen] = useState(false);
  const updateStatus = useMutation({
    mutationFn: (status: OrderStatus) =>
      api.adminUpdateOrderStatus({ token, code: order.code, status }),
    onSuccess: (res) => {
      refresh();
      toast(`Status ${res.order.code} diubah jadi ${orderStatusMeta(res.order.status).label} ♡`);
    },
    onError: (e) => toast(e instanceof Error ? e.message : "Gagal mengubah status pesanan."),
  });

  return (
    <li className="rounded-[24px] bg-white p-5 ring-1 ring-[#f3e7c3]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <p className="font-display text-lg font-semibold">{order.code}</p>
        <StatusChip status={order.status} />
        <p className="text-sm font-bold text-[#6f6a5e]">{fmtDateTime(order.createdAt)}</p>
        <p className="font-display ml-auto text-lg font-semibold text-[#e87f1e]">{formatIDR(order.total)}</p>
      </div>
      <p className="mt-1 font-semibold text-[#4c4636]">
        {order.name} · {order.city} · {order.items.reduce((s, i) => s + i.qty, 0)} item ·{" "}
        {PAYMENT_LABELS[order.paymentMethod] ?? order.paymentMethod}
      </p>
      <p className="truncate text-sm font-semibold text-[#6f6a5e]">
        {order.items.map((i) => `${i.productName} x${i.qty}`).join(", ")}
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label htmlFor={`status-${order.code}`} className="text-sm font-black">
          Ubah status
        </label>
        <select
          id={`status-${order.code}`}
          value={order.status}
          disabled={updateStatus.isPending}
          onChange={(e) => updateStatus.mutate(e.target.value as OrderStatus)}
          className="rounded-full bg-[#FFF6D6] px-3 py-2 font-bold outline-none ring-1 ring-[#f0e3bd] focus:ring-2 focus:ring-[#FF9F43]"
        >
          {ORDER_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className={ghostBtn}
        >
          <span className="inline-flex items-center gap-1">
            {open ? "Tutup Detail" : "Lihat Detail"}
            <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
          </span>
        </button>
        <a
          href={`mailto:${order.email}?subject=${encodeURIComponent(`Pesanan ${order.code} di Sal Pretty Things`)}`}
          className={ghostBtn}
        >
          <span className="inline-flex items-center gap-1.5">
            <Mail className="h-4 w-4 text-[#e87f1e]" /> Email Pelanggan
          </span>
        </a>
        <a href={`tel:${order.phone}`} className={ghostBtn}>
          <span className="inline-flex items-center gap-1.5">
            <Phone className="h-4 w-4 text-[#e87f1e]" /> {order.phone}
          </span>
        </a>
      </div>

      {open && (
        <div className="mt-4 border-t border-dashed border-[#f0e3bd] pt-4">
          <h3 className="font-display font-semibold">Isi Paket</h3>
          <ul className="mt-2 space-y-1.5">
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
          <dl className="mt-3 space-y-1 text-sm font-bold text-[#4c4636]">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatIDR(order.subtotal)}</dd></div>
            {order.discount > 0 && (
              <div className="flex justify-between text-[#2e7d4f]"><dt>Diskon promo</dt><dd>-{formatIDR(order.discount)}</dd></div>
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
          <p className="mt-3 text-sm font-semibold text-[#6f6a5e]">
            Dikirim ke: {order.name}, {order.address}, {order.city} {order.postal}
            <br />
            Kontak: {order.email} · {order.phone} · Pembayaran:{" "}
            {PAYMENT_LABELS[order.paymentMethod] ?? order.paymentMethod}
          </p>
        </div>
      )}
    </li>
  );
}

function OrdersTab({
  data,
  token,
  toast,
  refresh,
  filter,
  setFilter,
}: {
  data: Dashboard;
  token: string;
  toast: (m: string) => void;
  refresh: () => void;
  filter: string;
  setFilter: (f: string) => void;
}) {
  const [query, setQuery] = useState("");
  const chips = [
    { value: "semua", label: "Semua", count: data.orders.length },
    ...ORDER_STATUSES.map((s) => ({
      value: s.value as string,
      label: s.label,
      count: data.orders.filter((o) => o.status === s.value).length,
    })),
  ];
  const q = query.trim().toLowerCase();
  const orders = data.orders.filter((o) => {
    if (filter !== "semua" && o.status !== filter) return false;
    if (!q) return true;
    return (
      o.code.toLowerCase().includes(q) ||
      o.name.toLowerCase().includes(q) ||
      o.email.toLowerCase().includes(q) ||
      o.city.toLowerCase().includes(q)
    );
  });

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-display text-2xl font-semibold">Pesanan Masuk</h2>
        <span className="rounded-full bg-white px-3 py-1 text-sm font-black ring-1 ring-[#f0e3bd]">
          {orders.length} pesanan
        </span>
        <div className="w-full sm:ml-auto sm:w-72">
          <SearchBox value={query} onChange={setQuery} placeholder="Cari kode, nama, email, kota…" label="admin-order-search" />
        </div>
      </div>
      <p className="mt-1 font-semibold text-[#6f6a5e]">
        Ubah status pesanan di sini — pelanggan langsung melihat status terbarunya di halaman Lacak
        Pesanan.
      </p>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter status pesanan">
        {chips.map((chip) => (
          <button
            key={chip.value}
            type="button"
            aria-pressed={filter === chip.value}
            onClick={() => setFilter(chip.value)}
            className={`rounded-full px-4 py-2 text-sm font-black transition ${
              filter === chip.value
                ? "bg-[#FF9F43] text-white shadow-[0_4px_12px_rgba(255,159,67,0.45)]"
                : "bg-white ring-1 ring-[#f0e3bd] hover:bg-[#FFF0B8]"
            }`}
          >
            {chip.label} ({chip.count})
          </button>
        ))}
      </div>

      {data.orders.length === 0 ? (
        <EmptyNote
          title="Belum ada pesanan"
          message="Pesanan pelanggan akan muncul di sini begitu ada yang checkout. Kamu bisa mengubah statusnya dari Diproses sampai Selesai."
        />
      ) : orders.length === 0 ? (
        <EmptyNote
          title="Tidak ada pesanan yang cocok"
          message="Coba ubah filter status atau kata pencarianmu ya."
        />
      ) : (
        <ul className="mt-5 space-y-3">
          {orders.map((order) => (
            <OrderCard key={order.code} order={order} token={token} toast={toast} refresh={refresh} />
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------------------------------- Produk ---------------------------------- */

const IMAGE_CHOICES = [
  "tops-1", "tops-2", "tops-3", "tops-4", "tops-5",
  "bottoms-1", "bottoms-2", "bottoms-3", "bottoms-4", "bottoms-5",
  "accessories-1", "accessories-2", "accessories-3", "accessories-4", "accessories-5",
  "footwear-1", "footwear-2", "footwear-3", "footwear-4", "footwear-5",
] as const;

function productPayload(p: AdminProduct, overrides: Partial<AdminProduct> = {}) {
  const merged = { ...p, ...overrides };
  return {
    id: merged.id,
    name: merged.name,
    category: merged.category as "tops" | "bottoms" | "accessories" | "footwear",
    subcategory: merged.subcategory,
    price: merged.price,
    compareAt: merged.compareAt,
    description: merged.description,
    details: merged.details,
    colors: merged.colors,
    sizes: merged.sizes,
    isNew: merged.isNew,
    isBestSeller: merged.isBestSeller,
    active: merged.active,
    image: merged.image as (typeof IMAGE_CHOICES)[number],
  };
}

function ProductsTab({
  data,
  token,
  toast,
  refresh,
}: {
  data: Dashboard;
  token: string;
  toast: (m: string) => void;
  refresh: () => void;
}) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<AdminProduct | "new" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string>("");

  const toggleActive = useMutation({
    mutationFn: (p: AdminProduct) =>
      api.adminSaveProduct({ token, ...productPayload(p, { active: !p.active }) }),
    onSuccess: (res) => {
      refresh();
      toast(
        res.product.active
          ? `${res.product.name} sekarang tampil di toko ♡`
          : `${res.product.name} disembunyikan dari toko.`,
      );
    },
    onError: (e) => toast(e instanceof Error ? e.message : "Gagal mengubah produk."),
  });

  const deleteProduct = useMutation({
    mutationFn: (productId: string) => api.adminDeleteProduct({ token, productId }),
    onSuccess: () => {
      refresh();
      setConfirmDelete("");
      toast("Produk dihapus dari katalog.");
    },
    onError: (e) => toast(e instanceof Error ? e.message : "Gagal menghapus produk."),
  });

  const restoreProduct = useMutation({
    mutationFn: (productId: string) => api.adminRestoreProduct({ token, productId }),
    onSuccess: () => {
      refresh();
      toast("Produk dipulihkan ke versi bawaan katalog ♡");
    },
    onError: (e) => toast(e instanceof Error ? e.message : "Gagal memulihkan produk."),
  });

  const q = query.trim().toLowerCase();
  const products = data.products.filter(
    (p) =>
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.subcategory.toLowerCase().includes(q) ||
      (CATEGORY_LABELS[p.category] ?? "").toLowerCase().includes(q),
  );

  if (editing) {
    return (
      <ProductForm
        key={editing === "new" ? "new" : editing.id}
        product={editing === "new" ? null : editing}
        token={token}
        toast={toast}
        refresh={refresh}
        onClose={() => setEditing(null)}
      />
    );
  }

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-display text-2xl font-semibold">Kelola Produk</h2>
        <span className="rounded-full bg-white px-3 py-1 text-sm font-black ring-1 ring-[#f0e3bd]">
          {data.stats.activeProducts} aktif dari {data.stats.totalProducts}
        </span>
        <button type="button" onClick={() => setEditing("new")} className={`${primaryBtn} ml-auto px-5 py-2.5`}>
          <span className="inline-flex items-center gap-1.5">
            <Plus className="h-5 w-5" /> Tambah Produk
          </span>
        </button>
        <div className="w-full sm:w-72">
          <SearchBox value={query} onChange={setQuery} placeholder="Cari nama atau kategori produk…" label="admin-product-search" />
        </div>
      </div>
      <p className="mt-1 font-semibold text-[#6f6a5e]">
        Sunting nama, harga, dan detail produk, sembunyikan yang sedang habis, atau tambah produk baru.
        Perubahan langsung tampil di toko.
      </p>

      {products.length === 0 ? (
        <EmptyNote title="Produk tidak ditemukan" message="Coba kata pencarian lain ya." />
      ) : (
        <ul className="mt-5 space-y-3">
          {products.map((p) => (
            <li
              key={p.id}
              className={`flex gap-4 rounded-[24px] bg-white p-4 ring-1 ring-[#f3e7c3] ${p.active ? "" : "opacity-75"}`}
            >
              <img
                src={IMAGES[p.image]}
                alt={p.name}
                className="h-24 w-20 shrink-0 rounded-2xl object-cover sm:h-28 sm:w-24"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h3 className="font-display font-semibold leading-snug">{p.name}</h3>
                  {p.isNew && (
                    <span className="rounded-full bg-[#A8D8F0] px-2 py-0.5 text-[11px] font-black text-[#17455e]">BARU</span>
                  )}
                  {p.isBestSeller && (
                    <span className="rounded-full bg-[#222222] px-2 py-0.5 text-[11px] font-black text-white">TERLARIS</span>
                  )}
                  {!p.active && (
                    <span className="rounded-full bg-[#EDE9DF] px-2 py-0.5 text-[11px] font-black text-[#6f6a5e]">DISEMBUNYIKAN</span>
                  )}
                  {p.isCustom && (
                    <span className="rounded-full bg-[#FDE7EF] px-2 py-0.5 text-[11px] font-black text-[#a33b5e]">BUATANMU</span>
                  )}
                  {!p.isCustom && p.isEdited && (
                    <span className="rounded-full bg-[#FFF0B8] px-2 py-0.5 text-[11px] font-black text-[#8a5a12]">DISUNTING</span>
                  )}
                </div>
                <p className="mt-0.5 text-xs font-bold text-[#6f6a5e]">
                  {CATEGORY_LABELS[p.category]} · {p.subcategory} · Rating{" "}
                  {p.rating.toLocaleString("id-ID")} ({p.reviews} ulasan)
                </p>
                <p className="mt-1">
                  {p.compareAt && (
                    <span className="mr-2 text-sm font-bold text-[#b6ad97] line-through">{formatIDR(p.compareAt)}</span>
                  )}
                  <span className="font-display text-lg font-semibold text-[#e87f1e]">{formatIDR(p.price)}</span>
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <button type="button" onClick={() => setEditing(p)} className={ghostBtn}>
                    <span className="inline-flex items-center gap-1.5">
                      <Pencil className="h-4 w-4 text-[#e87f1e]" /> Sunting
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={toggleActive.isPending}
                    onClick={() => toggleActive.mutate(p)}
                    className={ghostBtn}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {p.active ? <EyeOff className="h-4 w-4 text-[#6f6a5e]" /> : <Eye className="h-4 w-4 text-[#2e7d4f]" />}
                      {p.active ? "Sembunyikan" : "Tampilkan"}
                    </span>
                  </button>
                  {!p.isCustom && p.isEdited && (
                    <button
                      type="button"
                      disabled={restoreProduct.isPending}
                      onClick={() => restoreProduct.mutate(p.id)}
                      className={ghostBtn}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <RotateCcw className="h-4 w-4 text-[#2c5a75]" /> Pulihkan Bawaan
                      </span>
                    </button>
                  )}
                  {p.isCustom &&
                    (confirmDelete === p.id ? (
                      <>
                        <button
                          type="button"
                          disabled={deleteProduct.isPending}
                          onClick={() => deleteProduct.mutate(p.id)}
                          className="rounded-full bg-[#a33b5e] px-4 py-2 text-sm font-black text-white transition hover:bg-[#8c2f4f] disabled:opacity-60"
                        >
                          Ya, Hapus Permanen
                        </button>
                        <button type="button" onClick={() => setConfirmDelete("")} className={ghostBtn}>
                          Batal
                        </button>
                      </>
                    ) : (
                      <button type="button" onClick={() => setConfirmDelete(p.id)} className={ghostBtn}>
                        <span className="inline-flex items-center gap-1.5">
                          <Trash2 className="h-4 w-4 text-[#a33b5e]" /> Hapus
                        </span>
                      </button>
                    ))}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ProductForm({
  product,
  token,
  toast,
  refresh,
  onClose,
}: {
  product: AdminProduct | null;
  token: string;
  toast: (m: string) => void;
  refresh: () => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(product?.name ?? "");
  const [category, setCategory] = useState(product?.category ?? "tops");
  const [subcategory, setSubcategory] = useState(product?.subcategory ?? "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [compareAt, setCompareAt] = useState(product?.compareAt ? String(product.compareAt) : "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [details, setDetails] = useState((product?.details ?? []).join("\n"));
  const [colors, setColors] = useState(
    (product?.colors ?? [{ name: "Pink Blush", hex: "#F7C8D8" }])
      .map((c) => `${c.name} ${c.hex}`)
      .join("\n"),
  );
  const [sizes, setSizes] = useState((product?.sizes ?? ["S", "M", "L", "XL"]).join(", "));
  const [image, setImage] = useState(product?.image ?? "tops-1");
  const [isNew, setIsNew] = useState(product?.isNew ?? true);
  const [isBestSeller, setIsBestSeller] = useState(product?.isBestSeller ?? false);
  const [active, setActive] = useState(product?.active ?? true);
  const [error, setError] = useState("");

  const save = useMutation({
    mutationFn: (payload: ReturnType<typeof productPayload>) =>
      api.adminSaveProduct({ token, ...payload }),
    onSuccess: (res) => {
      refresh();
      toast(
        product
          ? `${res.product.name} berhasil diperbarui ♡`
          : `${res.product.name} ditambahkan ke toko ♡`,
      );
      onClose();
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Gagal menyimpan produk."),
  });

  const parseColors = () =>
    colors
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const match = line.match(/^(.*?)\s*(#[0-9a-fA-F]{6})$/);
        if (match) return { name: (match[1] ?? "").trim() || "Warna", hex: (match[2] ?? "#F7C8D8").toUpperCase() };
        return { name: line, hex: "#F7C8D8" };
      });

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const priceNum = Number(price.replace(/[^\d]/g, ""));
    const compareNum = compareAt.trim() ? Number(compareAt.replace(/[^\d]/g, "")) : null;
    if (!name.trim()) return setError("Kasih nama produknya ya.");
    if (!subcategory.trim()) return setError("Isi subkategorinya ya, misalnya Blus atau Tas.");
    if (!price.trim() || Number.isNaN(priceNum)) return setError("Isi harga produknya dalam Rupiah ya.");
    if (compareNum !== null && compareNum <= priceNum)
      return setError("Harga coret harus lebih besar dari harga jual, atau kosongkan saja.");
    const parsedColors = parseColors();
    if (parsedColors.length === 0) return setError("Tambahkan minimal satu warna ya.");
    const parsedSizes = sizes.split(",").map((s) => s.trim()).filter(Boolean);
    if (parsedSizes.length === 0) return setError("Tambahkan minimal satu ukuran ya.");
    setError("");
    save.mutate({
      id: product?.id ?? "",
      name: name.trim(),
      category: category as "tops" | "bottoms" | "accessories" | "footwear",
      subcategory: subcategory.trim(),
      price: priceNum,
      compareAt: compareNum,
      description: description.trim(),
      details: details.split("\n").map((d) => d.trim()).filter(Boolean).slice(0, 10),
      colors: parsedColors.slice(0, 8),
      sizes: parsedSizes.slice(0, 10),
      isNew,
      isBestSeller,
      active,
      image: image as (typeof IMAGE_CHOICES)[number],
    });
  };

  const checkbox = (label: string, value: boolean, setValue: (v: boolean) => void) => (
    <label className="flex cursor-pointer items-center gap-2 rounded-2xl bg-[#FFF6D6] px-4 py-3 font-bold ring-1 ring-[#f0e3bd]">
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => setValue(e.target.checked)}
        className="h-5 w-5 accent-[#FF9F43]"
      />
      {label}
    </label>
  );

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-display text-2xl font-semibold">
          {product ? "Sunting Produk" : "Tambah Produk Baru"}
        </h2>
        <button type="button" onClick={onClose} className={`${ghostBtn} ml-auto`}>
          ← Kembali ke Daftar Produk
        </button>
      </div>

      <form onSubmit={onSubmit} className="mt-5 rounded-[28px] bg-white p-6 ring-1 ring-[#f3e7c3]">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="product-name" className={labelCls}>Nama produk</label>
            <input
              name="name"
              id="product-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="misalnya: Blus Pita Pastel"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="product-category" className={labelCls}>Kategori</label>
            <select
              id="product-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as "tops" | "bottoms" | "accessories" | "footwear")}
              className={`${inputCls} appearance-none`}
            >
              {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="product-subcategory" className={labelCls}>Subkategori</label>
            <input
              name="subcategory"
              id="product-subcategory"
              value={subcategory}
              onChange={(e) => setSubcategory(e.target.value)}
              placeholder="misalnya: Blus, Tas, Sneakers"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="product-price" className={labelCls}>Harga jual (Rp)</label>
            <input
              id="product-price"
              type="number"
              inputMode="numeric"
              min={0}
              max={100000000}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="189000"
              className={inputCls}
            />
            {price && !Number.isNaN(Number(price)) && (
              <p className="mt-1 text-xs font-bold text-[#6f6a5e]">{formatIDR(Number(price))}</p>
            )}
          </div>
          <div>
            <label htmlFor="product-compare" className={labelCls}>Harga coret (Rp, opsional)</label>
            <input
              id="product-compare"
              type="number"
              inputMode="numeric"
              min={0}
              max={100000000}
              value={compareAt}
              onChange={(e) => setCompareAt(e.target.value)}
              placeholder="Kosongkan jika tidak diskon"
              className={inputCls}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="product-description" className={labelCls}>Deskripsi</label>
            <textarea
              name="description"
              id="product-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Ceritakan manisnya produk ini untuk pelangganmu…"
              className={`${inputCls} h-auto py-3`}
            />
          </div>
          <div>
            <label htmlFor="product-details" className={labelCls}>Detail produk (satu per baris)</label>
            <textarea
              id="product-details"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              rows={4}
              placeholder={"Bahan adem\nPotongan oversize\nCuci mesin mode lembut"}
              className={`${inputCls} h-auto py-3`}
            />
          </div>
          <div>
            <label htmlFor="product-colors" className={labelCls}>Warna (satu per baris)</label>
            <textarea
              id="product-colors"
              value={colors}
              onChange={(e) => setColors(e.target.value)}
              rows={4}
              placeholder={"Pink Blush #F7C8D8\nBiru Muda #A8D8F0"}
              className={`${inputCls} h-auto py-3`}
            />
            <p className="mt-1 text-xs font-bold text-[#6f6a5e]">
              Tulis nama warna lalu kode hex-nya, misalnya: Pink Blush #F7C8D8
            </p>
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="product-sizes" className={labelCls}>Ukuran (pisahkan dengan koma)</label>
            <input
              id="product-sizes"
              value={sizes}
              onChange={(e) => setSizes(e.target.value)}
              placeholder="S, M, L, XL — atau Satu Ukuran — atau 36, 37, 38, 39, 40"
              className={inputCls}
            />
          </div>
        </div>

        <fieldset className="mt-5">
          <legend className={labelCls}>Foto produk</legend>
          <p className="mt-1 text-xs font-bold text-[#6f6a5e]">
            Pilih dari foto katalog yang sudah ada di toko.
          </p>
          <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-10">
            {IMAGE_CHOICES.map((key) => (
              <button
                key={key}
                type="button"
                aria-label={`Pakai foto ${key}`}
                aria-pressed={image === key}
                onClick={() => setImage(key)}
                className={`overflow-hidden rounded-2xl ring-offset-2 transition ${
                  image === key ? "ring-4 ring-[#FF9F43]" : "ring-1 ring-[#f0e3bd] hover:ring-2 hover:ring-[#FF9F43]/60"
                }`}
              >
                <img src={IMAGES[key]} alt="" className="aspect-[4/5] w-full object-cover" loading="lazy" />
              </button>
            ))}
          </div>
        </fieldset>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {checkbox("Label BARU", isNew, setIsNew)}
          {checkbox("Label TERLARIS", isBestSeller, setIsBestSeller)}
          {checkbox("Tampil di toko", active, setActive)}
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-2xl bg-[#FDE7EF] px-4 py-3 font-bold text-[#a33b5e]">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button type="submit" disabled={save.isPending} className={`${primaryBtn} px-8 py-3.5`}>
            {save.isPending ? "Menyimpan…" : product ? "Simpan Perubahan" : "Tambah ke Toko ♡"}
          </button>
          <button type="button" onClick={onClose} className="rounded-full bg-[#FFF6D6] px-6 py-3.5 font-display font-semibold ring-1 ring-[#f0e3bd] transition hover:bg-[#FFF0B8]">
            Batal
          </button>
        </div>
      </form>
    </div>
  );
}

/* -------------------------------- Pelanggan --------------------------------- */

function CustomersTab({ data }: { data: Dashboard }) {
  const [query, setQuery] = useState("");
  const [openEmail, setOpenEmail] = useState<string>("");
  const q = query.trim().toLowerCase();
  const customers = data.customers.filter(
    (c) =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      c.city.toLowerCase().includes(q) ||
      c.phone.includes(q),
  );

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-display text-2xl font-semibold">Pelanggan</h2>
        <span className="rounded-full bg-white px-3 py-1 text-sm font-black ring-1 ring-[#f0e3bd]">
          {customers.length} pelanggan
        </span>
        <div className="w-full sm:ml-auto sm:w-72">
          <SearchBox value={query} onChange={setQuery} placeholder="Cari nama, email, kota, telepon…" label="admin-customer-search" />
        </div>
      </div>
      <p className="mt-1 font-semibold text-[#6f6a5e]">
        Semua orang yang pernah memesan, diurutkan dari yang paling banyak belanja.
      </p>

      {data.customers.length === 0 ? (
        <EmptyNote
          title="Belum ada pelanggan"
          message="Begitu ada pesanan pertama yang masuk, data pelanggannya akan tampil di sini lengkap dengan riwayat belanjanya."
        />
      ) : customers.length === 0 ? (
        <EmptyNote title="Pelanggan tidak ditemukan" message="Coba kata pencarian lain ya." />
      ) : (
        <ul className="mt-5 space-y-3">
          {customers.map((c) => {
            const open = openEmail === c.email;
            const theirOrders = data.orders.filter(
              (o) => o.email.toLowerCase() === c.email.toLowerCase(),
            );
            return (
              <li key={c.email} className="rounded-[24px] bg-white p-5 ring-1 ring-[#f3e7c3]">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="font-display flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E3F2FB] text-lg font-semibold text-[#2c5a75]">
                    {c.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-[11rem] flex-1">
                    <h3 className="font-display font-semibold leading-snug">{c.name}</h3>
                    <p className="truncate text-sm font-semibold text-[#6f6a5e]">
                      {c.email} · {c.phone} · {c.city}
                    </p>
                  </div>
                  <div className="ml-auto text-right">
                    <p className="font-display text-lg font-semibold text-[#e87f1e]">{formatIDR(c.totalSpent)}</p>
                    <p className="text-xs font-bold text-[#6f6a5e]">
                      {c.orders} pesanan · terakhir {fmtDate(c.lastOrderAt)}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setOpenEmail(open ? "" : c.email)}
                    className={ghostBtn}
                  >
                    <span className="inline-flex items-center gap-1">
                      {open ? "Tutup Riwayat" : "Lihat Riwayat Pesanan"}
                      <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
                    </span>
                  </button>
                  <a href={`mailto:${c.email}`} className={ghostBtn}>
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-4 w-4 text-[#e87f1e]" /> Kirim Email
                    </span>
                  </a>
                  <a href={`tel:${c.phone}`} className={ghostBtn}>
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="h-4 w-4 text-[#e87f1e]" /> Telepon
                    </span>
                  </a>
                </div>
                {open && (
                  <ul className="mt-4 divide-y divide-[#f6ecc9] border-t border-dashed border-[#f0e3bd] pt-2">
                    {theirOrders.map((o) => (
                      <li key={o.code} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
                        <span className="font-display font-semibold">{o.code}</span>
                        <StatusChip status={o.status} />
                        <span className="text-sm font-semibold text-[#6f6a5e]">
                          {fmtDate(o.createdAt)} · {o.items.reduce((s, i) => s + i.qty, 0)} item
                        </span>
                        <span className="font-display ml-auto font-semibold text-[#e87f1e]">
                          {formatIDR(o.total)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/* ----------------------------------- Pesan ---------------------------------- */

function MessagesTab({
  data,
  token,
  toast,
  refresh,
}: {
  data: Dashboard;
  token: string;
  toast: (m: string) => void;
  refresh: () => void;
}) {
  const [confirmDelete, setConfirmDelete] = useState<number>(0);
  const contact = data.messages.filter((m) => m.kind === "contact");
  const newsletterRows = data.messages.filter((m) => m.kind === "newsletter");
  const newsletter = [...new Map(newsletterRows.map((m) => [m.email.toLowerCase(), m])).values()];

  const markRead = useMutation({
    mutationFn: (args: { id: number; isRead: boolean }) =>
      api.adminMarkMessageRead({ token, ...args }),
    onSuccess: refresh,
    onError: (e) => toast(e instanceof Error ? e.message : "Gagal mengubah status pesan."),
  });
  const deleteMessage = useMutation({
    mutationFn: (id: number) => api.adminDeleteMessage({ token, id }),
    onSuccess: () => {
      refresh();
      setConfirmDelete(0);
      toast("Pesan dihapus.");
    },
    onError: (e) => toast(e instanceof Error ? e.message : "Gagal menghapus pesan."),
  });

  const deleteButtons = (id: number) =>
    confirmDelete === id ? (
      <>
        <button
          type="button"
          disabled={deleteMessage.isPending}
          onClick={() => deleteMessage.mutate(id)}
          className="rounded-full bg-[#a33b5e] px-4 py-2 text-sm font-black text-white transition hover:bg-[#8c2f4f] disabled:opacity-60"
        >
          Ya, Hapus
        </button>
        <button type="button" onClick={() => setConfirmDelete(0)} className={ghostBtn}>
          Batal
        </button>
      </>
    ) : (
      <button type="button" onClick={() => setConfirmDelete(id)} className={ghostBtn}>
        <span className="inline-flex items-center gap-1.5">
          <Trash2 className="h-4 w-4 text-[#a33b5e]" /> Hapus
        </span>
      </button>
    );

  return (
    <div className="mt-6 space-y-8">
      <section>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-2xl font-semibold">Pesan Masuk</h2>
          <span className="rounded-full bg-white px-3 py-1 text-sm font-black ring-1 ring-[#f0e3bd]">
            {data.stats.unreadMessages} belum dibaca
          </span>
        </div>
        <p className="mt-1 font-semibold text-[#6f6a5e]">
          Pesan dari formulir Hubungi Kami di toko.
        </p>
        {contact.length === 0 ? (
          <EmptyNote
            title="Kotak pesan masih kosong"
            message="Pesan pelanggan dari halaman Hubungi Kami akan masuk ke sini."
          />
        ) : (
          <ul className="mt-5 space-y-3">
            {contact.map((m) => (
              <li
                key={m.id}
                className={`rounded-[24px] p-5 ring-1 ${
                  m.isRead ? "bg-white ring-[#f3e7c3]" : "bg-[#FFF6D6] ring-[#FF9F43]/60"
                }`}
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {!m.isRead && (
                    <span className="rounded-full bg-[#FF9F43] px-2.5 py-0.5 text-[11px] font-black text-white">
                      BARU
                    </span>
                  )}
                  <h3 className="font-display font-semibold">{m.subject}</h3>
                  <span className="ml-auto text-sm font-bold text-[#6f6a5e]">{fmtDateTime(m.createdAt)}</span>
                </div>
                <p className="mt-0.5 text-sm font-bold text-[#6f6a5e]">
                  Dari {m.name} · {m.email}
                </p>
                <p className="mt-2 whitespace-pre-wrap font-semibold leading-relaxed text-[#4c4636]">{m.body}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`}
                    className={ghostBtn}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-4 w-4 text-[#e87f1e]" /> Balas via Email
                    </span>
                  </a>
                  <button
                    type="button"
                    disabled={markRead.isPending}
                    onClick={() => markRead.mutate({ id: m.id, isRead: !m.isRead })}
                    className={ghostBtn}
                  >
                    {m.isRead ? "Tandai Belum Dibaca" : "Tandai Sudah Dibaca"}
                  </button>
                  {deleteButtons(m.id)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-2xl font-semibold">Pelanggan Newsletter</h2>
          <span className="rounded-full bg-white px-3 py-1 text-sm font-black ring-1 ring-[#f0e3bd]">
            {newsletter.length} email
          </span>
        </div>
        <p className="mt-1 font-semibold text-[#6f6a5e]">
          Email yang mendaftar lewat formulir newsletter di footer toko.
        </p>
        {newsletter.length === 0 ? (
          <EmptyNote
            title="Belum ada yang mendaftar"
            message="Alamat email pelanggan newsletter akan tampil di sini."
          />
        ) : (
          <ul className="mt-5 space-y-2">
            {newsletter.map((m) => (
              <li
                key={m.id}
                className="flex flex-wrap items-center gap-3 rounded-[20px] bg-white px-5 py-3.5 ring-1 ring-[#f3e7c3]"
              >
                <Mail className="h-5 w-5 shrink-0 text-[#e87f1e]" />
                <span className="min-w-0 flex-1 truncate font-bold">{m.email}</span>
                <span className="text-sm font-semibold text-[#6f6a5e]">{fmtDate(m.createdAt)}</span>
                <a href={`mailto:${m.email}`} className={ghostBtn}>
                  Kirim Email
                </a>
                {deleteButtons(m.id)}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* -------------------------------- Pengaturan -------------------------------- */

function SettingsTab({
  data,
  token,
  toast,
  refresh,
  onTokenChange,
  onLogout,
}: {
  data: Dashboard;
  token: string;
  toast: (m: string) => void;
  refresh: () => void;
  onTokenChange: (token: string) => void;
  onLogout: () => void;
}) {
  const [promoCode, setPromoCode] = useState(data.settings.promoCode);
  const [promoRate, setPromoRate] = useState(String(data.settings.promoRatePercent));
  const [threshold, setThreshold] = useState(String(data.settings.freeShippingThreshold));
  const [shippingFee, setShippingFee] = useState(String(data.settings.shippingFee));
  const [announcement, setAnnouncement] = useState(data.settings.announcement);
  const [settingsError, setSettingsError] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const saveSettings = useMutation({
    mutationFn: () =>
      api.adminSaveSettings({
        token,
        promoCode: promoCode.trim().toUpperCase(),
        promoRatePercent: Number(promoRate),
        freeShippingThreshold: Number(threshold.replace(/[^\d]/g, "")),
        shippingFee: Number(shippingFee.replace(/[^\d]/g, "")),
        announcement: announcement.trim(),
      }),
    onSuccess: () => {
      refresh();
      toast("Pengaturan toko tersimpan dan langsung berlaku di toko ♡");
    },
    onError: (e) => setSettingsError(e instanceof Error ? e.message : "Gagal menyimpan pengaturan."),
  });

  const changePassword = useMutation({
    mutationFn: () => api.adminChangePassword({ token, currentPassword, newPassword }),
    onSuccess: (res) => {
      onTokenChange(res.token);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast("Kata sandi admin berhasil diganti ♡");
    },
    onError: (e) => setPasswordError(e instanceof Error ? e.message : "Gagal mengganti kata sandi."),
  });

  const section = (title: string, hint: string, children: ReactNode) => (
    <section className="rounded-[28px] bg-white p-6 ring-1 ring-[#f3e7c3]">
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      <p className="mt-1 text-sm font-semibold text-[#6f6a5e]">{hint}</p>
      {children}
    </section>
  );

  return (
    <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
      {section(
        "Promo & Ongkos Kirim",
        "Kode promo, besar diskon, dan ongkir yang berlaku untuk semua pelanggan.",
        <form
          className="mt-5 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (Number.isNaN(Number(promoRate)) || Number(promoRate) < 0 || Number(promoRate) > 90)
              return setSettingsError("Diskon promo harus antara 0 sampai 90 persen ya.");
            if (!threshold.trim() || !shippingFee.trim())
              return setSettingsError("Isi batas gratis ongkir dan ongkos kirimnya ya.");
            setSettingsError("");
            saveSettings.mutate();
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="settings-promo-code" className={labelCls}>Kode promo</label>
              <input
                name="promoCode"
                id="settings-promo-code"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder="PRETTY10"
                className={`${inputCls} uppercase`}
              />
              <p className="mt-1 text-xs font-bold text-[#6f6a5e]">Kosongkan untuk menonaktifkan promo.</p>
            </div>
            <div>
              <label htmlFor="settings-promo-rate" className={labelCls}>Diskon promo (%)</label>
              <input
                name="promoRatePercent"
                id="settings-promo-rate"
                type="number"
                value={promoRate}
                onChange={(e) => setPromoRate(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="settings-threshold" className={labelCls}>Gratis ongkir mulai (Rp)</label>
              <input
                id="settings-threshold"
                type="number"
                inputMode="numeric"
                min={0}
                max={100000000}
                value={threshold}
                onChange={(e) => setThreshold(e.target.value)}
                className={inputCls}
              />
              {threshold && !Number.isNaN(Number(threshold)) && (
                <p className="mt-1 text-xs font-bold text-[#6f6a5e]">
                  Belanja setelah diskon ≥ {formatIDR(Number(threshold))} gratis ongkir
                </p>
              )}
            </div>
            <div>
              <label htmlFor="settings-shipping" className={labelCls}>Ongkos kirim flat (Rp)</label>
              <input
                id="settings-shipping"
                type="number"
                inputMode="numeric"
                min={0}
                max={10000000}
                value={shippingFee}
                onChange={(e) => setShippingFee(e.target.value)}
                className={inputCls}
              />
              {shippingFee && !Number.isNaN(Number(shippingFee)) && (
                <p className="mt-1 text-xs font-bold text-[#6f6a5e]">{formatIDR(Number(shippingFee))} per pesanan</p>
              )}
            </div>
          </div>
          <div>
            <label htmlFor="settings-announcement" className={labelCls}>Teks bar pengumuman</label>
            <input
              name="announcement"
              id="settings-announcement"
              value={announcement}
              onChange={(e) => setAnnouncement(e.target.value)}
              placeholder="Selamat datang di toko kecil kami! ♡"
              className={inputCls}
            />
            <p className="mt-1 text-xs font-bold text-[#6f6a5e]">
              Tampil di bar biru paling atas toko, bersama kode promo.
            </p>
          </div>
          {settingsError && (
            <p role="alert" className="rounded-2xl bg-[#FDE7EF] px-4 py-3 font-bold text-[#a33b5e]">
              {settingsError}
            </p>
          )}
          <button type="submit" disabled={saveSettings.isPending} className={`${primaryBtn} w-full py-3.5`}>
            {saveSettings.isPending ? "Menyimpan…" : "Simpan Pengaturan Toko"}
          </button>
        </form>,
      )}

      <div className="space-y-6">
        {section(
          "Ganti Kata Sandi Admin",
          `Akun admin: ${data.username}. Mengganti kata sandi akan mengeluarkan sesi admin di perangkat lain.`,
          <form
            className="mt-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!currentPassword) return setPasswordError("Masukkan kata sandi saat ini ya.");
              if (newPassword.length < 8) return setPasswordError("Kata sandi baru minimal 8 karakter ya.");
              if (newPassword !== confirmPassword)
                return setPasswordError("Konfirmasi kata sandi baru belum sama. Periksa lagi ya.");
              setPasswordError("");
              changePassword.mutate();
            }}
          >
            <div>
              <label htmlFor="settings-current-password" className={labelCls}>Kata sandi saat ini</label>
              <input
                name="currentPassword"
                id="settings-current-password"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="settings-new-password" className={labelCls}>Kata sandi baru</label>
              <input
                name="newPassword"
                id="settings-new-password"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
                className={inputCls}
              />
            </div>
            <div>
              <label htmlFor="settings-confirm-password" className={labelCls}>Ulangi kata sandi baru</label>
              <input
                id="settings-confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className={inputCls}
              />
            </div>
            {passwordError && (
              <p role="alert" className="rounded-2xl bg-[#FDE7EF] px-4 py-3 font-bold text-[#a33b5e]">
                {passwordError}
              </p>
            )}
            <button type="submit" disabled={changePassword.isPending} className={`${primaryBtn} w-full py-3.5`}>
              {changePassword.isPending ? "Mengganti…" : "Ganti Kata Sandi"}
            </button>
          </form>,
        )}

        {section(
          "Sesi Admin",
          "Kamu sedang masuk sebagai admin di perangkat ini. Sesi berlaku 7 hari sejak masuk.",
          <button type="button" onClick={onLogout} className={`${ghostBtn} mt-5`}>
            <span className="inline-flex items-center gap-1.5">
              <LogOut className="h-4 w-4 text-[#a33b5e]" /> Keluar dari Halaman Admin
            </span>
          </button>,
        )}
      </div>
    </div>
  );
}
