import { Heart, ShoppingBag, Star } from "lucide-react";
import type { ApiResponse } from "./api";
import type { api } from "./api";

import heroImg from "./assets/hero.jpg";
import tops1 from "./assets/tops-1.jpg";
import tops2 from "./assets/tops-2.jpg";
import tops3 from "./assets/tops-3.jpg";
import tops4 from "./assets/tops-4.jpg";
import tops5 from "./assets/tops-5.jpg";
import bottoms1 from "./assets/bottoms-1.jpg";
import bottoms2 from "./assets/bottoms-2.jpg";
import bottoms3 from "./assets/bottoms-3.jpg";
import bottoms4 from "./assets/bottoms-4.jpg";
import bottoms5 from "./assets/bottoms-5.jpg";
import accessories1 from "./assets/accessories-1.jpg";
import accessories2 from "./assets/accessories-2.jpg";
import accessories3 from "./assets/accessories-3.jpg";
import accessories4 from "./assets/accessories-4.jpg";
import accessories5 from "./assets/accessories-5.jpg";
import footwear1 from "./assets/footwear-1.jpg";
import footwear2 from "./assets/footwear-2.jpg";
import footwear3 from "./assets/footwear-3.jpg";
import footwear4 from "./assets/footwear-4.jpg";
import footwear5 from "./assets/footwear-5.jpg";

export const IMAGES: Record<string, string> = {
  hero: heroImg,
  "tops-1": tops1,
  "tops-2": tops2,
  "tops-3": tops3,
  "tops-4": tops4,
  "tops-5": tops5,
  "bottoms-1": bottoms1,
  "bottoms-2": bottoms2,
  "bottoms-3": bottoms3,
  "bottoms-4": bottoms4,
  "bottoms-5": bottoms5,
  "accessories-1": accessories1,
  "accessories-2": accessories2,
  "accessories-3": accessories3,
  "accessories-4": accessories4,
  "accessories-5": accessories5,
  "footwear-1": footwear1,
  "footwear-2": footwear2,
  "footwear-3": footwear3,
  "footwear-4": footwear4,
  "footwear-5": footwear5,
};

export type Store = ApiResponse<typeof api, "getStore">;
export type Product = Store["products"][number];
export type CartItem = Store["cart"][number];
export type Order = Store["orders"][number];
export type Profile = Store["profile"];

export const CATEGORY_LABELS: Record<string, string> = {
  tops: "Atasan",
  bottoms: "Bawahan",
  accessories: "Aksesori",
  footwear: "Alas Kaki",
};

export function formatIDR(value: number): string {
  return "Rp" + value.toLocaleString("id-ID");
}

/** Sally Bunny — maskot kelinci orisinal Sal Pretty Things. */
export function SallyBunny({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 260" className={className} role="img" aria-label="Sally Bunny, maskot Sal Pretty Things">
      {/* telinga */}
      <ellipse cx="78" cy="58" rx="20" ry="54" fill="#FFFFFF" stroke="#222222" strokeWidth="4" transform="rotate(-8 78 58)" />
      <ellipse cx="142" cy="58" rx="20" ry="54" fill="#FFFFFF" stroke="#222222" strokeWidth="4" transform="rotate(8 142 58)" />
      <ellipse cx="79" cy="62" rx="9" ry="38" fill="#F7C8D8" transform="rotate(-8 79 62)" />
      <ellipse cx="141" cy="62" rx="9" ry="38" fill="#F7C8D8" transform="rotate(8 141 62)" />
      {/* badan / gaun biru muda */}
      <path d="M62 236 Q58 178 84 162 L136 162 Q162 178 158 236 Q110 250 62 236 Z" fill="#A8D8F0" stroke="#222222" strokeWidth="4" strokeLinejoin="round" />
      <path d="M84 162 Q110 178 136 162 L132 150 L88 150 Z" fill="#FFFFFF" stroke="#222222" strokeWidth="4" strokeLinejoin="round" />
      {/* lengan */}
      <ellipse cx="60" cy="196" rx="11" ry="20" fill="#FFFFFF" stroke="#222222" strokeWidth="4" transform="rotate(18 60 196)" />
      <ellipse cx="160" cy="196" rx="11" ry="20" fill="#FFFFFF" stroke="#222222" strokeWidth="4" transform="rotate(-18 160 196)" />
      {/* kaki */}
      <ellipse cx="88" cy="246" rx="16" ry="9" fill="#FF9F43" stroke="#222222" strokeWidth="4" />
      <ellipse cx="132" cy="246" rx="16" ry="9" fill="#FF9F43" stroke="#222222" strokeWidth="4" />
      {/* kepala */}
      <circle cx="110" cy="116" r="52" fill="#FFFFFF" stroke="#222222" strokeWidth="4" />
      {/* pipi */}
      <circle cx="76" cy="130" r="10" fill="#F7C8D8" opacity="0.85" />
      <circle cx="144" cy="130" r="10" fill="#F7C8D8" opacity="0.85" />
      {/* mata titik */}
      <circle cx="92" cy="114" r="4.5" fill="#222222" />
      <circle cx="128" cy="114" r="4.5" fill="#222222" />
      {/* hidung + mulut */}
      <path d="M106 126 Q110 122 114 126 Q110 131 106 126 Z" fill="#FF9F43" />
      <path d="M110 130 Q110 136 103 137 M110 130 Q110 136 117 137" fill="none" stroke="#222222" strokeWidth="3" strokeLinecap="round" />
      {/* pita oranye di telinga kanan */}
      <g transform="translate(150 34) rotate(14)">
        <path d="M0 0 L-20 -11 Q-24 0 -20 11 Z" fill="#FF9F43" stroke="#222222" strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M0 0 L20 -11 Q24 0 20 11 Z" fill="#FF9F43" stroke="#222222" strokeWidth="3.5" strokeLinejoin="round" />
        <circle cx="0" cy="0" r="6" fill="#FF9F43" stroke="#222222" strokeWidth="3.5" />
      </g>
      {/* hati kecil di gaun */}
      <path d="M110 206 c-3-6-14-6-14 2 c0 6 8 9 14 14 c6-5 14-8 14-14 c0-8-11-8-14-2 Z" fill="#FF9F43" />
    </svg>
  );
}

export function Stars({ rating, className = "h-4 w-4" }: { rating: number; className?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`Rating ${rating} dari 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={className}
          fill={i <= Math.round(rating) ? "#FF9F43" : "#E9DFC4"}
          color={i <= Math.round(rating) ? "#FF9F43" : "#E9DFC4"}
        />
      ))}
    </span>
  );
}

interface ProductCardProps {
  product: Product;
  wishlisted: boolean;
  onOpen: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
  onAddToCart: (product: Product) => void;
}

export function ProductCard({ product, wishlisted, onOpen, onToggleWishlist, onAddToCart }: ProductCardProps) {
  const discount = product.compareAt
    ? Math.round(((product.compareAt - product.price) / product.compareAt) * 100)
    : 0;
  return (
    <article className="pop-in group flex flex-col overflow-hidden rounded-[var(--radius)] bg-white shadow-[0_2px_14px_rgba(120,90,20,0.08)] ring-1 ring-[#f3e7c3]">
      <div className="relative">
        <button
          type="button"
          onClick={() => onOpen(product)}
          aria-label={`Lihat detail ${product.name}`}
          className="block w-full cursor-pointer"
        >
          <img
            src={IMAGES[product.image]}
            alt={product.name}
            className="aspect-[4/5] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            loading="lazy"
          />
        </button>
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-col gap-1.5">
          {product.isNew && (
            <span className="rounded-full bg-[#A8D8F0] px-2.5 py-0.5 text-[11px] font-black tracking-wide text-[#17455e]">
              BARU
            </span>
          )}
          {discount > 0 && (
            <span className="rounded-full bg-[#FF9F43] px-2.5 py-0.5 text-[11px] font-black tracking-wide text-white">
              -{discount}%
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => onToggleWishlist(product)}
          aria-label={wishlisted ? `Hapus ${product.name} dari wishlist` : `Tambah ${product.name} ke wishlist`}
          aria-pressed={wishlisted}
          className="absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-sm ring-1 ring-[#f3e7c3] transition hover:scale-110"
        >
          <Heart className="h-[18px] w-[18px]" fill={wishlisted ? "#FF9F43" : "none"} color="#FF9F43" />
        </button>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-3.5">
        <p className="text-[11px] font-black uppercase tracking-wider text-[#8fb9d4]">
          {CATEGORY_LABELS[product.category]} · {product.subcategory}
        </p>
        <button type="button" onClick={() => onOpen(product)} className="text-left">
          <h3 className="font-display text-[15px] font-semibold leading-snug text-[#222222]">{product.name}</h3>
        </button>
        <div className="flex items-center gap-1.5">
          <Stars rating={product.rating} className="h-3.5 w-3.5" />
          <span className="text-xs font-bold text-[#6f6a5e]">
            {product.rating.toLocaleString("id-ID")} ({product.reviews})
          </span>
        </div>
        <div className="mt-auto flex items-end justify-between gap-2 pt-1.5">
          <div>
            {product.compareAt && (
              <p className="text-xs font-bold text-[#b6ad97] line-through">{formatIDR(product.compareAt)}</p>
            )}
            <p className="font-display text-base font-semibold text-[#e87f1e]">{formatIDR(product.price)}</p>
          </div>
          <button
            type="button"
            onClick={() => onAddToCart(product)}
            aria-label={`Tambah ${product.name} ke keranjang`}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FF9F43] text-white shadow-[0_4px_12px_rgba(255,159,67,0.45)] transition hover:bg-[#f08a26] active:scale-95"
          >
            <ShoppingBag className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </article>
  );
}

export function SectionHeading({
  title,
  subtitle,
  actionLabel,
  onAction,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-2xl font-semibold text-[#222222] sm:text-3xl">
          {title} <span className="text-[#FF9F43]">♡</span>
        </h2>
        {subtitle && <p className="mt-1 text-sm font-semibold text-[#6f6a5e]">{subtitle}</p>}
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="rounded-full bg-white px-4 py-2 text-sm font-black text-[#e87f1e] ring-2 ring-[#FF9F43] transition hover:bg-[#FF9F43] hover:text-white"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
