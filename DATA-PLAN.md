# Data Plan

## Context provenance
- Verbatim build request: full e-commerce site for "Sal Pretty Things" with 17 pages (Home, Shop All, Tops, Bottoms, Accessories, Footwear, New Arrivals, Best Sellers, Product Details, Wishlist, Cart, Checkout, My Account, Order Tracking, About, Contact, FAQ), exact palette (#FF9F43, #A8D8F0, #FFF6D6, #FFFFFF, #222222), Fredoka/Baloo 2 headings + Nunito body, original bunny mascot "Sally Bunny" (explicitly not Miffy), announcement bar and hero copy supplied verbatim.
- No product catalog was supplied; the request asks for a complete store "ready for a real e-commerce project", so a starter catalog of ~20 products (5 per category) with IDR prices is authored as the store's own catalog, editable later. Cart, wishlist, orders, profile, and contact messages are real user data persisted server-side and start empty.

## Tested sources
### Image search CLI (build-time product/category/hero photos)
**Used by**: build-time asset sourcing only; accepted bytes copied into `client/src/assets/` and imported. No runtime external hosts.
**Test command**: `/opt/hatch/bin/image-search "cute pastel korean fashion blouse product photo" --max-results 3`
**Sample output**: 3 results with `media_url` (e.g. `https://img1.vvic.com/upload/1677729981028_92258.jpg`), `page_url`, and detailed descriptions confirming cute pastel Korean-style product photos.
**Processing**: per product/category, search a specific query, prefer simple HTTPS `media_url` without query string, preflight with browser-like headers + cross-origin Referer, download, verify image magic/dimensions, reject watermarked/hotlink-blocked/AVIF, keep only photos depicting the actual item type. Sally Bunny mascot is an original inline SVG illustration (no external image).

## Long-term data behavior
- **Refresh policy**: none; catalog is static store content, user data changes only through UI actions.
- **Growth**: cart/wishlist rows per product+variant; orders append with generated tracking codes; contact messages append.
- **Ordering**: products by category then featured order; orders newest first.
- **Time semantics**: order timestamps stored as instants, rendered viewer-local (Asia/Jakarta for the owner).

## Rejected approaches
- **Tried**: remote/CDN product image URLs rendered directly.
  **Why rejected**: signed/expiring links break from the published origin; bytes must be owned in `client/src/assets/`.
- **Tried**: client-only cart in localStorage.
  **Why rejected**: server actions + DB keep cart, wishlist, orders, and tracking durable across devices.
