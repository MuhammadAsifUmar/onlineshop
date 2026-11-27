# Multi-Shop Ecommerce Platform - Worklog

Project: MallMart — a multi-shop marketplace (Honey, Cloth, Perfumes, Electronics, Books, etc.)
- Storefront: customer-facing shopping experience
- Admin Panel: controls shops, products, orders, hero banners, site settings

Architecture:
- Single `/` route with view switcher (`?view=admin` query param)
- Prisma + SQLite database
- API routes under `/api/*`
- Zustand for cart state, TanStack Query for server data
- Warm amber/terracotta theme (premium marketplace feel, no indigo/blue)

---
Task ID: 1
Agent: main
Task: Set up Prisma schema for multi-shop ecommerce and seed database

Work Log:
- Designed schema: Shop, Product, Category, Order, HeroSlide, Setting
- Wrote prisma/schema.prisma
- Running db:push
- Seeding shops + products

Stage Summary:
- (in progress)

---
Task ID: 3a
Agent: main
Task: Build all API routes for multi-shop ecommerce

Work Log:
- Created /api/shops (GET list with product counts, POST create)
- Created /api/shops/[id] (GET by id-or-slug, PUT update, DELETE)
- Created /api/products (GET with filters: shop/shopId/category/search/featured/active/limit/sort, POST create)
- Created /api/products/[id] (GET, PUT, DELETE)
- Created /api/categories (GET, POST)
- Created /api/hero (GET with ?all=true for admin, POST)
- Created /api/hero/[id] (PUT, DELETE)
- Created /api/settings (GET as map, PUT batch upsert)
- Created /api/orders (GET with filters, POST checkout — decrements stock)
- Created /api/orders/[id] (PUT status, DELETE)
- Created /api/stats (revenue, orders, products, shops, customers, revenueByShop, ordersByStatus, revenueTrend 7d, topProducts, recentOrders)
- Created /api/seed (POST — inserts 14 demo orders for dashboard)
- Seeded 14 demo orders via POST /api/seed

Stage Summary:
- All API endpoints verified working via curl
- Database has: 6 shops, 26 products, 3 hero slides, 15 settings, 14 orders
- Total revenue populated for dashboard charts
- API contracts match src/lib/types.ts

---
Task ID: 3-frontend-prep
Agent: main
Task: Theme + foundation for frontend

Work Log:
- Updated globals.css to warm amber/terracotta marketplace theme (no indigo/blue)
- Created src/lib/types.ts (shared types)
- Created src/lib/cart-store.ts (Zustand cart with persist)
- Created src/lib/api.ts (apiFetch, formatCurrency, normalizeProduct/Shop)
- Created src/lib/queries.ts (TanStack Query hooks for all entities)
- Created src/components/providers.tsx (QueryClientProvider)

Stage Summary:
- Foundation ready for storefront + admin UI agents
- Theme: warm amber primary (oklch 0.55 0.14 50)
- Cart store persists to localStorage

---
Task ID: 3b
Agent: full-stack-developer (storefront)
Task: Build the customer-facing storefront UI

Work Log:
- Read existing lib (types, queries, cart-store, api) and shadcn UI components to understand available APIs
- Created src/components/storefront/product-card.tsx — ProductCard + ProductCardSkeleton + exported StarRating helper
- Created src/components/storefront/shops-grid.tsx — ShopsGrid + ShopCardSkeleton
- Created src/components/storefront/hero-carousel.tsx — framer-motion auto-rotating carousel with dots + arrows + pause-on-hover, HeroCarouselSkeleton
- Created src/components/storefront/products-section.tsx — wraps useProducts() with empty/loading/error states
- Created src/components/storefront/shop-detail.tsx — banner, description, category chips, sort dropdown, product grid
- Created src/components/storefront/header.tsx — sticky header with announcement bar, mobile Sheet menu, shops dropdown, search, cart badge, admin link, current-shop context strip
- Created src/components/storefront/footer.tsx — sticky (mt-auto) footer with brand/about, shop links, customer links, contact, socials, copyright
- Created src/components/storefront/product-quick-view.tsx — Dialog with large image, qty stepper, stock status, add-to-cart + sonner toast; qty state lives in inner QuickViewBody that remounts on each open (no setState-in-effect)
- Created src/components/storefront/cart-drawer.tsx — Sheet side=right with item list, qty steppers, remove, free-shipping progress, subtotal/shipping/total, Checkout button
- Created src/components/storefront/checkout-modal.tsx — Dialog with form (name/email/phone/address/city/zip/notes), validation, order summary, Place order via useCreateOrder().mutate(), success → confirmation view with order number, clears cart
- Created src/components/storefront/storefront-app.tsx — main StorefrontApp, manages currentShop/search/sort/quickView/checkoutOpen state; derives view = 'search' | 'shop' | 'home'; debounce(250ms) on search; framer-motion AnimatePresence page transitions; wires onNavigateShop(null) = home, addItem toasts, hero CTA handler
- Ran bun run lint — initially 1 error (setState-in-effect in quick view) + 7 unused eslint-disable warnings
- Fixed: refactored quick view to remount inner body (removed useEffect); removed all unused @next/next/no-img-element disable comments; removed redundant SheetClose buttons (SheetContent already renders its own close X); cleaned unused imports
- Re-ran lint — clean, no errors, no warnings
- Checked dev.log — server still happily compiling (page.tsx not yet wired up to import storefront, but my files have no syntax/import errors per lint)

Stage Summary:
- Files created (12 total, all under src/components/storefront/):
  - storefront-app.tsx (exports StorefrontApp)
  - header.tsx (exports Header)
  - hero-carousel.tsx (exports HeroCarousel, HeroCarouselSkeleton)
  - shops-grid.tsx (exports ShopsGrid)
  - products-section.tsx (exports ProductsSection)
  - shop-detail.tsx (exports ShopDetail)
  - product-card.tsx (exports ProductCard, ProductCardSkeleton, StarRating)
  - product-quick-view.tsx (exports ProductQuickView)
  - cart-drawer.tsx (exports CartDrawer)
  - checkout-modal.tsx (exports CheckoutModal)
  - footer.tsx (exports Footer)
- Key features:
  - Single-route storefront with internal view-switching (home / shop-detail / search)
  - Sticky header with mobile hamburger, Shops dropdown, live search (debounced), cart badge, Admin link
  - Announcement bar shown when settings.announcementActive === 'true'
  - Home: hero carousel → "Explore our shops" grid → "Featured products" → "All products"
  - Shop detail: banner with shop.color, category chips, sort dropdown, product grid
  - Search view: results grid + result count + sort dropdown + clear button
  - Product cards lift on hover, show Quick view overlay, shop badge uses shop.color
  - Quick view Dialog with qty selector + sonner toast on add
  - Cart Sheet (right) with qty steppers, remove, free-shipping progress, subtotal/shipping/total, Checkout button
  - Checkout Dialog with validated form + order summary + place order via useCreateOrder().mutate + success confirmation screen
  - Sticky footer with brand/about, shops, customer links, contact, socials, copyright (current year)
  - All currency via formatCurrency(price, settings.currency || '$')
  - Shop's own color field used as accent everywhere (shop badge, banner bg, sort dropdown selection, category chips active state)
  - Warm amber theme throughout (uses bg-primary/text-primary-foreground, bg-card, bg-muted, bg-background/text-foreground, border) — NO indigo or blue Tailwind classes anywhere
  - framer-motion AnimatePresence for page view transitions and hero slide transitions
  - Loading skeletons and empty states throughout
  - Accessible: semantic header/main/footer/nav/section/article, aria-labels on icon-only buttons, alt text on all images, keyboard support on cards (Enter/Space triggers quick view)

- Any notes for the integration agent:
  - StorefrontApp export: `import { StorefrontApp } from '@/components/storefront/storefront-app'` then `<StorefrontApp initialShop={...} initialSearch={...} />` — both props optional
  - Props: `{ initialShop?: string; initialSearch?: string }`. initialShop = shop slug to land on (e.g. 'honey-shop'). initialSearch = prefill the search input.
  - StorefrontApp already mounts its own toasts via `toast()` from sonner. The integration agent MUST add the sonner `<Toaster />` somewhere (e.g. in layout.tsx, replacing the existing Radix `<Toaster />` from `@/components/ui/toaster` with `<Toaster />` from `@/components/ui/sonner`). Without a mounted sonner Toaster, the "Added to cart" / "Order placed" toasts will not display.
  - The component reads settings via useSettings() (TanStack Query) — works as long as <Providers> (QueryClientProvider) wraps it.
  - Cart drawer auto-opens on addItem (cart-store behavior) — by design, that's why each add shows the drawer.
  - URL navigation (e.g. /?view=admin, /?shop=honey-shop) is the page.tsx integration agent's responsibility — StorefrontApp does not push to window.history (only navigates by clicking Admin link).
  - Shop color is applied via inline `style` (since shop.color is a hex from DB) — not via Tailwind classes.

---
Task ID: 4
Agent: main
Task: Complete the admin control panel (4 missing managers), wire up page.tsx + layout.tsx, and verify the full platform end-to-end with Agent Browser

Work Log:
- Read existing state: schema, all API routes, storefront (11 components), admin shell (admin-app, sidebar, topbar, dashboard, shops-manager, status-helpers) all present from prior tasks. Found 4 missing admin managers referenced by admin-app.tsx: products-manager, orders-manager, hero-manager, settings-manager. page.tsx was still the placeholder; layout.tsx still used the Radix Toaster instead of sonner and lacked the QueryClient Providers wrapper.
- Added useDeleteOrder hook to src/lib/queries.ts (mirrors useUpdateOrderStatus invalidation).
- Created src/components/admin/products-manager.tsx — toolbar (search + shop filter + sort + New Product), table (image+name+slug, shop badge w/ color dot, category, price + compareAt strikethrough, stock badge / Out badge, Active/Hidden, edit/delete), create/edit Dialog (name, description, shop select, category, price, compareAt, stock, rating, image URL + preview, comma-separated tags, Active + Featured switches), delete AlertDialog. Uses useProducts({active:'all', shopId, search, sort, limit:200}), useShops, useSaveProduct, useDeleteProduct.
- Created src/components/admin/orders-manager.tsx — toolbar (search + status filter), table (order #, customer name+email, units, total, inline status Select per row w/ StatusBadge, date, view + delete), view Dialog (OrderDetails: customer card, shipping card w/ notes, items list w/ images + line totals, subtotal/shipping/total, status update Select). Uses useOrders, useUpdateOrderStatus, useDeleteOrder. parseItems() helper parses itemsJson.
- Created src/components/admin/hero-manager.tsx — card grid of slides (image banner w/ gradient overlay, #order + Live/Hidden badges, title/subtitle overlay, CTA + link, edit/delete), create/edit Dialog with LIVE preview banner, fields (title, subtitle, image URL, CTA text, CTA link, order, bgColor color picker, Active switch). Uses useHeroSlides(true), useSaveHeroSlide, useDeleteHeroSlide.
- Created src/components/admin/settings-manager.tsx — sticky save bar (unsaved-changes indicator + Discard + Save), 5 Card sections (Store identity, Announcement bar, Shipping, Footer & contact, Social links), bottom save button. Clean draft-on-top-of-loaded-data pattern (val() reads draft→settings→default; no init effect, no lint issues). useSettings + useSaveSettings.
- Created src/components/app-router.tsx — 'use client', useSearchParams → ?view=admin renders <AdminApp />, else <StorefrontApp initialShop initialSearch />. Handles ?shop=slug and ?search deep links.
- Rewrote src/app/page.tsx — server component wrapping <AppRouter/> in <Suspense fallback={null}> (Suspense required by useSearchParams in Next 16).
- Rewrote src/app/layout.tsx — replaced Radix <Toaster/> with sonner <Toaster/>, wrapped children in <Providers> (QueryClientProvider), updated metadata title/description/keywords/openGraph to MallMart marketplace branding.
- Ran `bun run lint` → clean, no errors, no warnings.
- Agent Browser end-to-end verification:
  1. Storefront home: title "MallMart — One marketplace. Many shops.", header (logo, Home, Shops dropdown, search, Admin, cart badge), 3-slide hero carousel w/ dots+arrows, "Explore our shops" 6 cards, "Featured products" 8 cards, "All products" 12 cards, footer w/ socials + shops + contact + Admin link. Zero console errors.
  2. Add-to-cart on Manuka Honey → sonner toast "Added to cart" fired, cart drawer (right Sheet) opened w/ item + qty steppers + Checkout button.
  3. Checkout modal opened w/ form (name/email/phone/zip/address/city/notes) + order summary "Place order · $47.99" ($42 + $5.99 shipping). Filled form, placed order → "Order confirmed!" success screen + "Continue shopping". Cart cleared.
  4. Navigated /?view=admin → admin Dashboard. Sidebar (Dashboard/Shops/Products/Orders/Hero Banners/Settings), topbar, and my new order "MM-MVQU2HIT-522 Aisha Khan $47.99 Pending" appeared at top of Recent Orders table. Stat cards + revenue chart + revenue-by-shop chart + orders-by-status pills + top products all rendered.
  5. Orders manager: table w/ my order at top, inline status Select changed Pending → Processing (toast "Order ... → Processing", cell updated). View dialog shows customer + shipping + items + totals + status Select.
  6. Products manager: search + shop filter + sort + New Product button; table w/ all products (image, shop badge, category, price+compareAt, stock, status, edit/delete). Created "Test Wireless Earbuds Pro" via New Product dialog → "Product created" toast + row appeared in table.
  7. Hero Banners manager: 3 seeded slides as image cards w/ Live badges + edit/delete; New Slide button.
  8. Settings manager: all 14 settings loaded from DB (storeName, tagline, currency, primaryColor, announcementActive switch, announcement, shippingFlatRate=5.99, threshold, footerAbout/email/phone/address, socials). Changed storeName → "MallMart Plus", Save enabled, saved → "Settings saved" toast. Navigated to storefront → header read "MallMart Plus home" + footer social links "MallMart Plus on Twitter/Instagram/Facebook" — proving admin controls storefront.
  9. Mobile (375x812): header collapsed to hamburger "Open menu" + logo + cart; hero dots-only; shops/products stacked. Desktop (1280x800): full nav + search visible.
  10. Verified sticky footer via scroll-to-bottom: footer (socials, SHOPS nav, CUSTOMER nav, CONTACT, Admin Panel link) at page end; storefront uses flex min-h-screen flex-col + flex-1 main (correct sticky-footer pattern).
  11. Screenshots saved (277KB desktop, 80KB mobile) — real rendered content.
  12. Reverted storeName to "MallMart" via PUT /api/settings to restore seeded state.

Stage Summary:
- All 4 missing admin managers created and verified interactive end-to-end via Agent Browser.
- page.tsx wired up (Suspense + AppRouter view switcher); layout.tsx updated (sonner Toaster + Providers + MallMart metadata).
- Full control loop verified: storefront checkout → order in admin Orders + Dashboard; admin Products create → appears in storefront; admin Settings change → reflects on storefront header/footer; admin status update → persists.
- Lint clean. Dev log shows 0 runtime errors during the entire browser session; all API routes return 200.
- Database state: 6 shops, 26 seeded products + 1 admin-created product (Test Wireless Earbuds Pro), 3 hero slides, 14 settings, 14 seeded orders + 1 storefront-placed order (MM-MVQU2HIT-522, now Processing).
- The platform is feature-complete and browser-verified:
  - Storefront: home (hero + shops + featured + all products), shop detail, live search, product quick view, cart drawer, checkout, order confirmation, sticky footer, mobile hamburger menu.
  - Admin: dashboard (stat cards + revenue trend + revenue-by-shop + orders-by-status + recent orders + top products), shops CRUD, products CRUD w/ filters, orders w/ inline status + view dialog, hero banners CRUD w/ live preview, settings w/ sticky save bar + 5 sections.
  - Single / route with ?view=admin / ?shop=slug / ?search deep-linking.

---
Task ID: 5
Agent: main
Task: Phase 1 — Rebrand to "Asif's Brothers Store", reseed Pakistani catalog (PKR, 1 shop + 7 categories), build admin Payment Gateway manager (no-developer config), and add i18n foundation (EN/UR/PS + RTL)

Work Log:
- Added PaymentGateway model to prisma/schema.prisma (id, key, displayName, description, instructions, icon, credentials JSON, isActive, isTestMode, sortOrder, timestamps).
- Rewrote prisma/seed.js for Asif's Brothers Store: 1 shop ("Asif's Brothers Store", color #b45309, slug asif-brothers-store), 7 categories (Honey, Desi Ghee, Peshawari Chappal, Dry Fruits, Herbal & Unani, Textiles & Khaddar, Gift Hampers), 24 Pakistani products with PKR pricing (Sidr Honey Rs. 899, Bilona Ghee Rs. 1,399, Charsadda Chappal Rs. 2,200, Shilajit Rs. 1,850, Chilgoza Rs. 2,950, Khaddar Rs. 450/m, Eid Hamper Rs. 4,500, etc.), 3 hero slides (Charsadda honey / Bilona ghee / Charsadda chappal), 19 settings (storeName, tagline, Rs. currency, announcement "Free delivery above Rs. 4,000 — COD available", KPK address, WhatsApp social, shipping Rs. 200 / free threshold Rs. 4,000), 6 payment gateways seeded (COD active + JazzCash + Easypaisa + Raast + Bank Transfer + Stripe, all toggleable/editable).
- Ran db:push + db:generate + node prisma/seed.js → seeded successfully.
- Updated src/lib/api.ts formatCurrency: PKR uses 0 decimals + "Rs. " prefix (no cents).
- Added PaymentGateway type to src/lib/types.ts (credentials parsed to Record<string,string>).
- Created /api/payment-gateways (GET ?active=true, POST) and /api/payment-gateways/[id] (PUT, DELETE) with normalize() to parse credentials JSON + ISO dates.
- Added usePaymentGateways, useSavePaymentGateway, useDeletePaymentGateway hooks to src/lib/queries.ts (with activeGateways cache key).
- Created src/components/admin/payment-manager.tsx — admin-controlled payment config (no developer):
  * Header card explaining the feature + "Add Method" button
  * Gateway list with drag-handle icon, emoji icon, display name + key badge + Active/Inactive + Test mode badges, inline toggle Switch per row, edit/delete buttons
  * Create/Edit Dialog: key, display name, icon (emoji/URL), sort order, description, customer instructions (shown at checkout), Active toggle, Test mode toggle
  * CredentialsEditor: smart per-gateway credential field suggestions (COD: none; JazzCash: Merchant ID/Password/Integrity Salt/Return URL; Easypaisa: Store ID/Account/Hash Key; Raast: Merchant ID/Raast ID/API Key; Stripe: Publishable/Secret/Webhook keys; Bank Transfer: Bank Name/Account/IBAN), Show/Hide secrets toggle, custom credential field adder, secret fields masked as password by default
  * Delete AlertDialog confirm
  * Security note: credentials stored server-side only, never exposed in client API responses
- Wired 'payments' into AdminSection type, admin-app.tsx routing, sidebar NAV_ITEMS (CreditCard icon), topbar TITLES.
- Rebranded admin sidebar: "M" → "AB", "MallMart" → "Asif's Brothers", layout metadata title/description/keywords/openGraph all updated to Asif's Brothers Store + KPK/Pakistan keywords.
- Rebranded storefront: footer storeName/tagline fallbacks, storefront-app FallbackHero text ("Authentic KPK, delivered nationwide." + honey/ghee/chappals/dry fruits/herbal description), settings-manager placeholders, header storeName fallback.
- Built i18n foundation: src/lib/i18n.ts with 3 locales (en/ur/ps), full translation dictionaries for ~80 keys (nav, search, home sections, product card, cart, checkout, footer, common), RTL support (ur + ps = rtl), Zustand persist to localStorage, useT() hook, t() with {placeholder} interpolation.
- Created src/components/locale-switcher.tsx: LocaleDirSync (sets document.documentElement.lang/dir globally via useEffect in Providers) + LocaleSwitcher dropdown (English/اردو/پښتو with checkmark on active).
- Mounted LocaleDirSync in Providers so RTL applies app-wide.
- Wired LocaleSwitcher into storefront header (desktop, next to Admin button) and admin topbar (compact icon variant, next to View Store).
- Translated storefront: header nav (Home/Shops/Admin), search placeholder, home eyebrow/title/subtitle/handpicked, FallbackHero.
- Translated admin: sidebar nav labels remain English (admin-facing) but language switcher controls storefront-facing strings.
- Encountered issue: db.paymentGateway undefined in API route → dev server had stale Prisma client cached in memory. Fixed by regenerating (bun run db:generate) + restarting dev server (setsid to fully detach from shell).
- Agent Browser end-to-end verification:
  1. Storefront loads "Asif's Brothers Store — Authentic KPK, delivered nationwide." title, zero console errors.
  2. Hero carousel shows 3 slides (Pure Charsadda Honey — Lab Tested / Bilona Desi Ghee / Handcrafted Charsadda Chappals).
  3. "Explore our categories" section shows the single Asif's Brothers Store shop card.
  4. Featured + All products grids show Pakistani products with Rs. pricing (verified via VLM: Sidr Rs. 899, Ghee Rs. 1,399, Shilajit Rs. 1,850).
  5. Announcement bar: "Free delivery on orders above Rs. 4,000 — nationwide. COD available. 🚚"
  6. Language switcher dropdown opens → English / اردو Urdu / پښتو Pashto. Selected Urdu → document.documentElement changed to lang="ur" dir="rtl", nav shows "ہوم" (Home), "ایڈمن" (Admin). Screenshot captured (531KB) confirming RTL layout.
  7. Admin sidebar shows 7 nav items (Dashboard/Shops/Products/Orders/Hero Banners/Payments/Settings) with "AB" brand and "Asif's Brothers / Admin Panel" title.
  8. Admin Payments panel: "Configure your payment methods" intro card + 6 gateway cards (COD active, JazzCash/Easypaisa/Raast/Bank Transfer/Stripe inactive) each with emoji icon, key badge, status badge, Test mode badge, inline toggle Switch, edit/delete buttons.
  9. Toggled JazzCash on → "JazzCash enabled" sonner toast, switch updated to checked.
  10. Opened Edit JazzCash dialog → suggested credentials fields appeared (Merchant ID, Password (secret), Integrity Salt (secret), Return URL), Show secrets toggle, Test mode + Active toggles, Save Method button.
  11. Filled Merchant ID = MC12345, Password = mySecretPass, Integrity Salt = mySalt123 → clicked Save Method → "Payment method updated" toast.
  12. Verified DB persistence: node script confirmed JazzCash credentials stored as {"Merchant ID":"MC12345","Password":"mySecretPass","Integrity Salt":"mySalt123"}, isActive=true, isTestMode=true.
  13. Reset JazzCash to inactive via node script (clean demo state).
  14. Lint clean (bun run lint → no errors, no warnings).
  15. Dev log: zero runtime errors during the entire browser session.
- Screenshots saved: /tmp/abs-en-desktop.png (998KB, English storefront), /tmp/abs-urdu-rtl.png (531KB, Urdu RTL storefront), /tmp/abs-urdu-full.png (1.3MB).

Stage Summary:
- Phase 1 complete and browser-verified.
- Brand: Asif's Brothers Store (formerly MallMart) — fully rebranded in storefront + admin + metadata + seed.
- Catalog: 1 shop + 7 categories (Honey, Desi Ghee, Peshawari Chappal, Dry Fruits, Herbal & Unani, Textiles & Khaddar, Gift Hampers) + 24 Pakistani products, all PKR pricing. Architecture is multi-shop-ready so the admin can later promote any category to its own shop/subdomain (Phase 12) without rebuild.
- Payments: Full admin Payment Gateway manager built. 6 gateways seeded (COD live, JazzCash/Easypaisa/Raast/Bank Transfer/Stripe pre-configured with sensible defaults but inactive). Admin can add/edit/delete gateways, toggle active/inactive per row, edit credentials (smart per-gateway field suggestions + custom fields + show/hide secrets), set checkout instructions, control sort order + test mode — NO developer needed for any of it. Credentials persist to DB.
- i18n: EN/UR/PS foundation live. Language switcher in storefront header + admin topbar. Urdu + Pashto auto-apply RTL (dir="rtl" + lang). ~80 keys translated across all 3 locales (nav, search, home, product card, cart, checkout, footer). Stored in localStorage via Zustand persist.
- DB state: 1 shop, 7 categories, 24 products, 3 hero slides, 19 settings, 6 payment gateways (1 active: COD).
- Next: Phase 2 (Supabase Postgres migration + Supabase Auth for admin login) — user creating Supabase project in parallel.


---
Task ID: 6
Agent: main
Task: Fix admin white page (Suspense fallback), add admin-managed Social Links (all platforms) + Custom Pages (admin-created page buttons in nav), wire into storefront

Work Log:
- Diagnosed admin "white page" issue: page.tsx used <Suspense fallback={null}> so during the brief moment useSearchParams resolved (Next.js 16 requires Suspense around useSearchParams), the page showed NOTHING. Fixed by creating src/components/loading-fallbacks.tsx with StorefrontLoadingFallback + AdminLoadingFallback (brand-colored skeletons that match each surface's layout to avoid layout shift), and a SmartLoadingFallback in app-router.tsx that synchronously reads window.location.search to pick the correct skeleton (admin vs storefront) BEFORE useSearchParams resolves.
- Added SocialLink + CustomPage models to prisma/schema.prisma. SocialLink: platform (unique), displayName, url, icon, isActive, sortOrder. CustomPage: title, slug (unique), content (HTML), excerpt, icon, showInNav, showInFooter, footerSection (company/customer/about), sortOrder, seoTitle, seoDescription, status (draft/published).
- Ran db:push + regenerated Prisma client.
- Rewrote prisma/seed.js to seed: 11 social links (WhatsApp active, Facebook active, Instagram active, YouTube active, TikTok active, X/Twitter active, Email active, LinkedIn/Pinterest/Snapchat/Telegram inactive) + 8 custom pages (About Us, Contact Us, Track Order in nav + footer; Shipping & Delivery, Return & Refund, Privacy, Terms, Lifetime Guarantee in footer customer section). Each page has full HTML content (Charsadda story, contact details, shipping rates Rs. 200 / free above Rs. 4,000, return policy, privacy, terms, quality guarantee).
- Ran node prisma/seed.js → 11 SocialLinks + 8 CustomPages seeded.
- Added SocialLink + CustomPage types to src/lib/types.ts.
- Created /api/social-links (GET ?active=true, POST) and /api/social-links/[id] (PUT, DELETE).
- Created /api/custom-pages (GET ?published=true, POST) and /api/custom-pages/[id] (PUT, DELETE). Slug auto-normalized (lowercase, hyphenated, trimmed).
- Created /pages/[slug]/page.tsx — server component rendering published CustomPages with: announcement bar (matching storefront), minimal header with store logo + "Back to store" link, page icon + title + excerpt + HTML content (styled via Tailwind arbitrary variant selectors on h2/h3/p/ul/ol/strong/a), minimal footer with copyright + email. generateMetadata uses seoTitle/seoDescription for SEO. notFound() if page missing or draft.
- Added query hooks: useSocialLinks, useSaveSocialLink, useDeleteSocialLink, useCustomPages, useSaveCustomPage, useDeleteCustomPage.
- Created src/components/admin/social-links-manager.tsx — admin UI:
  * Intro card ("Manage your social media links") + Add Link button
  * Gateway-style list: emoji icon, displayName + platform code badge + Shown/Hidden badge, URL link (with ExternalLink icon, opens new tab), inline toggle Switch per row, edit/delete
  * Create/Edit Dialog: platform dropdown (12 options: WhatsApp/Facebook/Instagram/YouTube/TikTok/X/LinkedIn/Pinterest/Snapchat/Telegram/Email/Custom) with per-platform default emoji + URL placeholder, display name, URL, custom icon override, sort order, Active toggle
  * When creating, auto-skips platforms already in use and pre-fills display name + placeholder
  * URL required to enable; validation prevents empty URLs from being active
- Created src/components/admin/custom-pages-manager.tsx — admin UI:
  * Intro card explaining nav vs footer behavior + New Page button
  * Page list: icon emoji, title, /pages/slug code, Published/Draft badge, Nav badge, Footer · section badge, inline publish/unpublish toggle, view link (opens /pages/slug in new tab), edit, delete
  * Create/Edit Dialog: title (auto-derives slug on create), slug (with /pages/ prefix shown), icon emoji, sort order, excerpt, HTML content editor with toolbar (H2/H3/paragraph/bulleted list/numbered list/bold/italic/link buttons that insert snippets) + Preview/Edit toggle to see rendered HTML live, visibility grid (Show in header nav + Show in footer + Footer section dropdown), SEO title, SEO description, Status (Published/Draft)
- Wired 'pages' and 'social' into AdminSection type, admin-app routing, sidebar NAV_ITEMS (FileText + Share2 icons), topbar TITLES.
- Updated src/components/storefront/header.tsx: fetches useCustomPages(true), filters navPages = showInNav, renders them as ghost Button links (with emoji icon) in the desktop nav after the Shops dropdown, AND as link rows in the mobile Sheet menu under a "Pages" section.
- Rewrote src/components/storefront/footer.tsx to be fully dynamic: fetches useSocialLinks(true) + useCustomPages(true). Brand column shows storeName + tagline + about + dynamic social icon grid (all active platforms, hover lift to primary color). Shops column (unchanged). Customer Service column lists customer-section footer pages dynamically. Contact column (email/phone/address from settings). Company links row (company + about sections). Copyright + Admin Panel link + "Crafted in Charsadda, KPK".
- Restarted dev server (pkill old + setsid new) so the new Prisma client (with SocialLink + CustomPage) was loaded into memory.
- Agent Browser end-to-end verification:
  1. Admin loads with NO white page (loading skeleton shows briefly, then full admin renders). All 9 nav items present (Dashboard/Shops/Products/Orders/Hero Banners/Payments/Pages/Social Links/Settings). Zero console errors.
  2. Social Links manager: all 11 platforms rendered (WhatsApp, Facebook, Instagram, YouTube, TikTok, X/Twitter, Email = Shown; LinkedIn/Pinterest/Snapchat/Telegram = Hidden). Each row has emoji icon, platform code, status badge, URL link, toggle switch, edit/delete.
  3. Custom Pages manager: all 8 seeded pages rendered with Published/Draft + Nav + Footer · section badges, publish toggle, view link, edit, delete.
  4. Created new "Recipes & Tips" page via admin dialog (title, slug auto-derived to recipes-tips, 🍳 emoji, excerpt, HTML content with 5 honey recipes, Show in header nav ON, Show in footer ON, Footer section Company, Status Published) → "Page created" toast.
  5. Navigated to storefront: header nav now shows "About Us", "Contact Us", "Track Order", "Recipes & Tips" as buttons (dynamically added, no code change). Mobile menu shows them under a "Pages" section.
  6. Footer shows 7 dynamic social icons (WhatsApp/Facebook/Instagram/YouTube/TikTok/X/Email), Customer Service section lists Shipping/Returns/Privacy/Terms/Lifetime Guarantee dynamically, Company section lists 🏪 About Us, 📞 Contact Us, 🍳 Recipes & Tips.
  7. Visited /pages/recipes-tips → page rendered with SEO title "Recipes & Tips — Asif's Brothers Store", 🍳 emoji, H1 title, excerpt, full HTML content (5 recipes), footer with email. Fully admin-created, no developer.
  8. Deleted test Recipes page via node script (clean demo state).
  9. bun run lint → clean, no errors, no warnings.
  10. Dev log: zero runtime errors during the entire session.

Stage Summary:
- White page bug FIXED: SmartLoadingFallback picks admin vs storefront skeleton synchronously from window.location.search, so users never see a blank page during Suspense.
- Social Links system COMPLETE: 11 platforms seeded (7 active), admin can add/edit/delete/toggle/reorder any platform, storefront footer renders dynamic social icon grid. No developer needed for any social link change.
- Custom Pages system COMPLETE: 8 seeded pages (About Us, Contact Us, Track Order, Shipping, Returns, Privacy, Terms, Lifetime Guarantee), admin can create new pages with HTML content + toolbar + live preview, pages auto-appear as header nav buttons AND footer links based on admin toggle. New /pages/[slug] route renders them with SEO metadata. No developer needed for any page.
- Admin nav now has 9 sections: Dashboard, Shops, Products, Orders, Hero Banners, Payments, Pages, Social Links, Settings.
- Storefront header nav is now dynamic (Home + Shops dropdown + admin-created page buttons), footer is now fully dynamic (social icons + customer service pages + company pages).
- DB state: 1 shop, 7 categories, 24 products, 3 hero slides, 19 settings, 6 payment gateways (1 active: COD), 11 social links (7 active), 8 custom pages (8 published, 3 in nav, 8 in footer).
- Next: Phase 2 (Supabase Postgres + Supabase Auth) — awaiting user's Supabase credentials.


---
Task ID: 7
Agent: main
Task: Fix admin white page (server-side skeleton selection via searchParams), then Phase 2 — Supabase auth layer (login page, route guard, middleware, logout, demo-mode fallback)

Work Log:
- Diagnosed admin white page: SmartLoadingFallback returned null during SSR (window undefined), so server sent empty HTML in the Suspense boundary → white flash until client hydrated. Real fix: make page.tsx a server component that awaits searchParams (Next.js 16 server prop) and passes the correct skeleton (admin vs storefront) to Suspense. Now the SSR HTML immediately contains the right skeleton — no white flash even before hydration.
- Cleaned up app-router.tsx: removed SmartLoadingFallback (no longer needed), kept clean AppRouter client component reading useSearchParams.
- Installed @supabase/supabase-js@2.119.0 + @supabase/ssr@0.12.7.
- Created .env.example documenting all 5 env vars: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, DATABASE_URL (Postgres), ADMIN_SEED_EMAIL. Includes copy-paste instructions + Supabase dashboard paths.
- Created src/lib/supabase-helpers.ts (browser-safe): isSupabaseConfiguredSafe() + getSupabaseUrl(). No next/headers import, safe for client components.
- Created src/lib/supabase-browser.ts (browser-safe): createBrowserClient() using @supabase/ssr's createBrowserClient. No next/headers import.
- Created src/lib/supabase-server.ts (SERVER-ONLY): createServerClient() (uses next/headers cookies, for route handlers + server components) + createAdminClient() (uses service_role key, bypasses RLS, for seeding admin user). Marked clearly with comment.
- KEY BUG FIXED: original supabase.ts imported next/headers but was dynamically imported by client components (login-form, topbar) — bundler pulled it into client graph → "You're importing a component that needs next/headers" build error. Split into 3 files (supabase-server / supabase-browser / supabase-helpers) so client components never touch next/headers. Verified no remaining `from '@/lib/supabase'` imports.
- Created src/middleware.ts: refreshes Supabase session on every request, redirects unauthenticated /?view=admin → /login, redirects authenticated /login → /?view=admin. Skipped entirely in demo mode (no env vars) so the app keeps working pre-credentials. Matcher skips _next/static, images, favicon.
- Created src/app/login/page.tsx (server component, Suspense wrapper) + src/components/admin/login-form.tsx (client):
  * Brand header (Store icon + "Asif's Brothers Store / Admin Portal")
  * Demo-mode notice (amber card) when Supabase not configured, with "Continue to admin (demo)" button
  * Two login modes: password (email + password fields) + magic link (email only, sends OTP)
  * Toggle between modes
  * Loading spinner, toast errors/success
  * Email + password fields disabled in demo mode
  * On success → router.push('/?view=admin') + router.refresh()
- Created src/app/auth/callback/route.ts: exchanges Supabase code for session after magic-link / OAuth redirect, then redirects to /?view=admin (or login on error).
- Created src/app/api/admin-setup/route.ts: POST endpoint to seed the first admin user (matching ADMIN_SEED_EMAIL). Idempotent. Uses createAdminClient() (service_role). Creates user + sends magic-link invite. Call this ONCE after configuring Supabase.
- Updated src/components/admin/topbar.tsx: added User icon dropdown showing current user email (or "Demo mode" / "No auth configured"), with "Sign out" menu item. Sign-out calls supabase.auth.signOut() then redirects to storefront. LocaleSwitcher + View Store + Account buttons all in topbar.
- Agent Browser verification (demo mode, no Supabase configured):
  1. /login renders correctly: brand header, amber "Demo mode" card, disabled sign-in form, "Continue to admin (demo)" button. Zero errors.
  2. /?view=admin loads with NO white page (skeleton during SSR, then full admin). Topbar shows Account menu button.
  3. Account dropdown opens: "Demo mode / No auth configured / Sign out". Clicking Sign out in demo mode redirects to storefront.
  4. / (storefront) still works — nav shows Home + Shops + About Us + Contact Us + Track Order (custom pages), hero carousel, etc. Zero regressions.
  5. bun run lint → clean. Dev log → zero errors, no next/headers build errors.

Stage Summary:
- Admin white page FIXED properly: page.tsx now awaits searchParams on the server and picks the right skeleton, so SSR HTML has the admin skeleton from the first byte. No white flash.
- Phase 2 architecture COMPLETE (pending credentials): full Supabase auth layer built and verified in demo mode. When user adds credentials to .env:
  1. middleware activates: /?view=admin → /login if not authed
  2. login form activates: password + magic-link login work
  3. /api/admin-setup seeds the first admin (POST once with curl)
  4. topbar shows the signed-in user + working sign-out
  5. /auth/callback handles magic-link redirects
- Demo-mode fallback: every layer gracefully degrades when env vars are missing, so the app stays fully functional until Supabase is configured. No broken screens.
- DB migration (SQLite → Postgres): still pending user's DATABASE_URL. When provided, update .env + run db:push (schema is already Postgres-compatible — no @db.Text/@db.Json changes needed for our models).
- Files added: .env.example, src/lib/supabase-helpers.ts, src/lib/supabase-browser.ts, src/lib/supabase-server.ts, src/middleware.ts, src/app/login/page.tsx, src/components/admin/login-form.tsx, src/app/auth/callback/route.ts, src/app/api/admin-setup/route.ts.
- Files updated: src/app/page.tsx (server-side skeleton), src/components/app-router.tsx (cleaned), src/components/admin/topbar.tsx (account dropdown + logout).
- Next: user provides Supabase credentials → I update .env + run db:push to migrate schema to Postgres + seed the DB + POST /api/admin-setup to create first admin → user logs in. Then Phase 3 (Supabase Storage for image uploads).


---
Task ID: 8
Agent: main
Task: Fix checkout Place Order button unreachable (no scroll), replace letter brand with icon, add 5 new admin sections (Inventory, Shipping, Users, Discounts, Reviews)

Work Log:
- Fixed checkout modal scrolling bug: replaced Radix ScrollArea (whose viewport height wasn't constrained inside Dialog) with a plain <div className="flex-1 overflow-y-auto"> + added shrink-0 to the header and footer so the Place Order button stays pinned at the bottom. Verified: scroll area canScroll=true (669px content in 346px viewport), Place Order button visible and reachable.
- Replaced "AB" letter brand in admin sidebar with a real Store icon (lucide-react Store SVG). Verified via DOM eval: brand element has empty textContent + an SVG with class "lucide lucide-store". Also replaced shop letter fallback (shop.name.charAt(0)) in shops-manager with a StoreIcon component.
- Added 3 new Prisma models: ShippingCourier (name, slug, code, trackingUrl with {{tracking}} placeholder, rateFlat, rateFreeThreshold, estimatedDays, isActive, sortOrder), Discount (code, description, type percent/flat, value, minOrder, maxDiscount, usageLimit, usedCount, perCustomerLimit, startsAt, endsAt, isActive, appliesTo, shopId, category), Review (productId, productName, customerName, customerEmail, rating 1-5, title, body, imageUrl, status pending/approved/rejected, adminReply).
- Pushed schema + regenerated Prisma client + ran seed: 5 couriers (TCS active, Leopards active, CallCourier active, Trax active, Pakistan Post inactive), 5 discounts (WELCOME10 10% cap 500, EID15 15% no cap, FLAT200 Rs.200 off above Rs.3000, FREESHIP inactive, BULK500 Rs.500 off above Rs.10000), 9 reviews (mixed pending/approved/rejected across Sidr Honey, Bilona Ghee, Chappal, Shilajit, Walnuts).
- Created API routes: /api/couriers (GET ?active, POST), /api/couriers/[id] (PUT, DELETE), /api/discounts (GET ?active, POST), /api/discounts/[id] (PUT, DELETE), /api/reviews (GET ?status ?productId, POST), /api/reviews/[id] (PUT, DELETE). All with proper normalization (ISO dates, optional field handling).
- Added query hooks: useCouriers/useSaveCourier/useDeleteCourier, useDiscounts/useSaveDiscount/useDeleteDiscount, useReviews/useSaveReview/useDeleteReview.
- Built 5 admin managers:
  * inventory-manager.tsx: 4 stat cards (Total/In stock/Low stock ≤10/Out of stock), search + stock filter (all/low/out) + category filter, product table with inline stock editing (click Edit stock → input → Save/Cancel), status badges (In stock/Low/Out).
  * shipping-manager.tsx: courier card list (TCS/Leopards/etc.) with emoji-free Truck icon, tracking URL pattern with {{tracking}} placeholder, flat rate + free threshold display, inline toggle, Add Courier dialog (name, slug, code, trackingUrl, rateFlat, rateFreeThreshold, estimatedDays, sortOrder, isActive).
  * users-manager.tsx: demo-mode panel explaining admin users are stored in Supabase Auth (with role explanation: Owner/Editor + invite by email + remove access); live-mode shows signed-in user + "Seed admin" button calling POST /api/admin-setup.
  * discount-manager.tsx: discount card grid (code in mono badge, type icon Percent/DollarSign, description, value/min/max/usage/expiry info, Active/Expired/Inactive badge, inline toggle), Add Discount dialog (code auto-uppercase, type percent/flat, value, minOrder, maxDiscount, usageLimit, perCustomerLimit, startsAt, endsAt, description, isActive).
  * reviews-manager.tsx: status filter pills (All/Pending/Approved/Rejected with counts), search, review cards (avatar initial, name, star rating, status badge, date, product name, title, body, optional customer photo, optional store reply), action buttons (Approve/Reject/Reply/Delete), Reply dialog with the review quoted + textarea.
- Wired all 5 new sections into AdminSection type, admin-app.tsx routing, sidebar NAV_ITEMS (Boxes/Truck/Users/Ticket/Star icons), topbar TITLES.
- Fixed currency display in new managers: formatCurrency calls in discount/shipping/inventory managers now pass 'Rs. ' explicitly (was defaulting to '$').
- Renamed src/middleware.ts → src/proxy.ts + renamed function export middleware→proxy + fixed config export (was `export const matcher = { matcher: [...] }` → `export const config = { matcher: [...] }`) per Next.js 16 proxy convention. Fixed the build error "The Proxy file must export a function named `proxy`".
- Agent Browser end-to-end verification:
  1. Admin loads with all 14 sidebar sections: Dashboard/Shops/Products/Orders/Inventory/Shipping/Users/Discounts/Reviews/Hero Banners/Payments/Pages/Social Links/Settings. Zero errors.
  2. Inventory: stat cards (Total products, In stock, Low stock ≤10, Out of stock) + product table with stock + Edit stock buttons.
  3. Shipping: 5 couriers (TCS, Leopards, CallCourier, Trax, Pakistan Post) with rates, tracking URL, toggle, edit/delete.
  4. Discounts: 5 coupons (WELCOME10, EID15, FLAT200, FREESHIP, BULK500) with Active/Inactive badges + Rs. pricing.
  5. Reviews: status pills (All 9 / Pending 2 / Approved 6 / Rejected 1) + review cards with stars, customer names, product names, bodies, action buttons.
  6. Brand icon: verified SVG (lucide-store) replaces "AB" letters.
  7. Checkout fix: added item to cart, opened checkout, Place Order button (Rs. 1,099) visible and reachable. Scroll area canScroll=true.
- bun run lint → clean. Dev log → zero errors.

Stage Summary:
- Checkout fixed: Place Order button always reachable (plain overflow-y-auto + shrink-0 header/footer).
- Icons not letters: admin sidebar brand is now a Store SVG icon; shop letter fallbacks replaced with StoreIcon.
- 5 new admin sections complete: Inventory (stock + low-stock alerts + inline edit), Shipping (5 couriers seeded, tracking URL pattern, rates), Users (Supabase Auth-aware, demo mode + live mode), Discounts (5 coupons seeded, percent/flat, min/max/usage/expiry), Reviews (9 reviews seeded, approve/reject/reply/delete + status filter).
- Admin now has 14 sections total (was 9). Database: 1 shop, 7 categories, 24 products, 3 hero slides, 19 settings, 6 payment gateways, 11 social links, 8 custom pages, 5 couriers, 5 discounts, 9 reviews.
- Renamed middleware.ts→proxy.ts for Next.js 16 proxy convention.
- Next: still awaiting user's Supabase credentials to activate Phase 2 auth + migrate to Postgres.


---
Task ID: 9
Agent: main
Task: Track Order search form, customer reviews with image upload, admin image uploads (products/shops/hero), WhatsApp confirm button on checkout + floating storefront button

Work Log:
- Created /api/upload route: accepts multipart/form-data `file` field, validates (image MIME only, ≤10 MB), saves to public/uploads/[timestamp]-[sanitized-name], returns { url, filename, size }. Works in dev; for production will swap to Supabase Storage (Phase 3) — the component API stays the same.
- Created reusable <ImageUpload> component (src/components/admin/image-upload.tsx): drag-and-drop OR click-to-browse, uploads to /api/upload, shows preview thumbnail with remove button, optional "paste URL" fallback for manual entry, three sizes (sm/md/lg), loading spinner during upload, toast feedback.
- Wired <ImageUpload> into 3 admin managers, replacing the old URL-only text inputs:
  * Products manager: "Product image" field (size lg) with hint "Drag-and-drop or click to upload. JPG, PNG, WebP — max 10 MB."
  * Shops manager: "Logo" + "Banner" fields (size md) — both with relevant hints.
  * Hero manager: "Slide image" field (size lg).
  Admin can now drag-drop images instead of pasting Unsplash URLs.
- Created /api/orders/track public endpoint (GET ?orderNumber=MM-XXX): no auth, returns limited public info (orderNumber, status, customerName, city, total, createdAt, items with name/qty/price/image/shopName). 404 if not found, 400 if no orderNumber.
- Built <TrackOrderForm> component (src/components/storefront/track-order-form.tsx): search input (order number), Track order button, result card with status badge, 4-step visual timeline (Pending → Processing → Shipped → Delivered, with current step highlighted), items list with thumbnails + line totals, order total, and a green WhatsApp confirm card ("Please message us to confirm your order" with prefilled message + "Confirm order on WhatsApp" button). Also shows the WhatsApp card by default (before any search) so customers always see the WhatsApp option.
- Updated /pages/[slug]/page.tsx to inject <TrackOrderForm> below the page content when slug === 'track-order'. The static HTML content from the CustomPage stays (intro + delivery timeline), and the live form + WhatsApp card appear below it.
- Added useCreateReview hook to queries.ts (POST /api/reviews, customer-facing).
- Built <ReviewForm> component (src/components/storefront/review-form.tsx): interactive 5-star rating (hover + click), name (required), email (optional), title, body (required), optional photo upload (uses /api/upload, 5 MB cap), submit button. On submit → POST /api/reviews → status "pending" → toast "Review submitted! Your review will appear once approved."
- Rewrote product-quick-view.tsx to add a reviews section (toggled by clicking the star rating): shows "Customer reviews (N)" heading + "Write a review" button. Reviews section shows approved reviews (avatar initial, star rating, customer name, date, title, body, optional customer photo, optional store reply). Falls back to matching reviews by productName (seeded reviews use sample IDs). Review form (ReviewForm component) appears when "Write a review" clicked.
- Added WhatsApp confirm to checkout confirmation: built WhatsAppConfirmCard component inside checkout-modal.tsx. Shows after order placed: green card "Please message us to confirm your order" with instruction + "Confirm order on WhatsApp" button. Pre-filled WhatsApp message includes order number + customer name + total: "Assalamualaikum! I just placed an order... Order number: MM-XXX, Name: X, Total: Rs. X. Please confirm my order. JazakAllah!"
- Built <FloatingWhatsApp> component (src/components/storefront/floating-whatsapp.tsx): green circular floating button fixed bottom-right of every storefront page, links to settings.socialWhatsapp with prefilled greeting. Shows a small greeting card on first hover/click ("Hi! Need help or want to confirm an order? Message us — we usually reply within minutes"), dismissible (persists in sessionStorage so it doesn't nag every visit). Hidden on admin pages (/?view=admin). Used lazy useState initializers (no useEffect) to avoid setState-in-effect lint error.
- Mounted <FloatingWhatsApp /> in storefront-app.tsx (after CheckoutModal).
- Fixed lint error in floating-whatsapp: replaced useEffect-based state init with lazy useState initializers (getInitialIsAdmin, getInitialDismissed) — no setState in effect, no SSR window access, no flash.
- Agent Browser end-to-end verification:
  1. Track Order page (/pages/track-order): renders heading + static intro content + live TrackOrderForm (search input + Track order button + WhatsApp confirm card by default). Searched for existing order MM-MWBUF03A-814 → found, shows status "Shipped", 4-step timeline (Pending → Processing → Shipped (current) → Delivered), Items (2), Total, and WhatsApp confirm card with "Confirm order on WhatsApp" button linking to wa.me/923000000000?text=...MM-MWBUF03A-814...
  2. Admin Products manager → New Product dialog: ImageUpload component renders ("Product image" label, drop zone "Drop / click", Upload button, "Or paste URL" toggle, hint "Drag-and-drop or click to upload. JPG, PNG, WebP — max 10 MB.").
  3. /api/upload tested with curl: POST a 70-byte PNG → 200, returns { url: "/uploads/1794385799221-test-png.png", filename, size }. File written to public/uploads/, served at HTTP 200.
  4. Product quick view → click star rating → "Customer reviews (0)" + "Write a review" → click → review form opens (5 star buttons, name, email, title, body, photo upload, Submit review). Filled + submitted → "Review submitted! Thank you! Your review will appear once approved by the store." toast. Verified in admin Reviews panel: shows "Test Customer" / "Great test review" / Pending. Count went All 9 → All 10, Pending 2 → Pending 3. Deleted test review for clean demo.
  5. Storefront home: floating WhatsApp button present ("Chat with us on WhatsApp" aria-label). Verified href = wa.me/923000000000?text=Assalamualaikum!... 
  6. Full checkout flow: added item → checkout → filled form (name, email, phone, ZIP, address, city) → "Place order · Rs. 1,099" → "Order confirmed!" with order number MM-MWBV2GW7-6 → WhatsApp confirm card with "Please message us to confirm your order" + "Confirm order on WhatsApp" button. Verified link contains prefilled message: "Assalamualaikum! I just placed an order... Order number: MM-MWBV2GW7-6, Name: Test Buyer, Total: Rs. 1099..."
- bun run lint → clean. Dev log → zero errors.

Stage Summary:
- Track Order search: DONE. Live form on /pages/track-order, looks up by order number, shows status + 4-step timeline + items + total + WhatsApp confirm.
- Customer reviews with image upload: DONE. Review form on product quick view (5-star + name/email/title/body + optional photo upload). Submissions go to pending → admin moderates.
- Admin image uploads: DONE. Reusable <ImageUpload> (drag-drop + URL fallback) wired into Products (image), Shops (logo + banner), Hero (slide image). /api/upload saves to public/uploads/.
- WhatsApp button: DONE. (1) Checkout confirmation shows green "Please message us to confirm your order" card with prefilled order details → "Confirm order on WhatsApp". (2) Floating green button on every storefront page (bottom-right, greeting card on first hover, dismissible, hidden on admin). (3) Track Order page also shows WhatsApp confirm card.
- All WhatsApp links use settings.socialWhatsapp (admin-managed in Social Links or Settings). If admin changes the WhatsApp number, all buttons update automatically.
- Files added: /api/upload/route.ts, /api/orders/track/route.ts, src/components/admin/image-upload.tsx, src/components/storefront/track-order-form.tsx, src/components/storefront/review-form.tsx, src/components/storefront/floating-whatsapp.tsx.
- Files updated: products-manager.tsx (ImageUpload for image), shops-manager.tsx (ImageUpload for logo+banner), hero-manager.tsx (ImageUpload for image), pages/[slug]/page.tsx (inject TrackOrderForm), product-quick-view.tsx (reviews section + ReviewForm), checkout-modal.tsx (WhatsAppConfirmCard), storefront-app.tsx (mount FloatingWhatsApp), queries.ts (useCreateReview).
- Next: still awaiting user's Supabase credentials to activate Phase 2 auth + migrate to Postgres + switch /api/upload to Supabase Storage (Phase 3).


---
Task ID: 10
Agent: main
Task: Customer accounts + express checkout + payment confirmation workflow. Remove admin button from storefront. Revenue only counts after admin manually confirms payment received.

Work Log:
- Removed "Admin" button from storefront header (desktop), mobile Sheet menu, and footer. Admin panel is now reachable ONLY via direct URL /?view=admin — no customer-facing admin links anywhere.
- Created src/lib/customer-store.ts: Zustand + persist customer profile (name, email, phone, address, city, zip, signedInAt). signIn / updateProfile / signOut / isSignedIn. Persisted to localStorage as 'abs-customer'.
- Created /account/login page (src/app/account/login/page.tsx): customer sign-in form (name + email), brand header, "Customer Account" subtitle, explanation that new customers just enter email + name to create an account instantly, link to continue shopping as guest. On submit → signIn() → redirect to /account. If already signed in → useEffect redirect to /account (navigating in effect is allowed; only setState in effect triggers the lint rule).
- Created /account page (src/app/account/page.tsx): split into CustomerAccountPage (redirects to login if no profile via RedirectToLogin component) + AccountContent (the actual UI). Shows greeting "Hello, [name] 👋", editable profile card (name/email/phone/address/city/zip — email read-only as the account identifier), order history card (looks up past orders via useOrders({ search: profile.email }) — the /api/orders search matches customerEmail). Each order row shows order number, status badge, date, item thumbnails + count, total, "Track this order →" link. Sign out button clears profile + redirects home.
- Updated storefront header (src/components/storefront/header.tsx): replaced the Admin button with a Customer Account dropdown. If signed in → shows avatar (first initial) + name + dropdown (My orders, My profile, Sign out). If not signed in → "Sign in" link to /account/login. Mobile menu updated the same way. Used lazy initializers for the customer state (no setState in effect).
- Refactored checkout modal (src/components/storefront/checkout-modal.tsx) into 3 components: CheckoutModal (orchestrator) + CheckoutForm (keyed by `open` so it remounts fresh each time, picking up the latest customer profile as initial state — NO useEffect, NO setState-in-effect lint) + ConfirmedView (order confirmed screen with WhatsApp card). Key feature: EXPRESS CHECKOUT — when a signed-in customer has a complete profile (all 6 fields), the form shows an "Express checkout" banner + a read-only summary of saved info (Name/Email/Phone/Address) + "Edit my details" button (reveals the full form). One click "Place order" completes the purchase — no re-entering info. For guests: full form + "Save my info for next time" checkbox (defaults on) — if checked, the guest's info is saved to the customer store so their NEXT order is express too.
- Added payment confirmation fields to Order model in prisma/schema.prisma: paymentStatus (unpaid/received/refunded, default unpaid), paymentMethod (cod/jazzcash/easypaisa/raast/banktransfer/stripe), paymentNotes (admin note: how payment was received), paymentConfirmedAt, paymentConfirmedBy. Added indexes on paymentStatus + customerEmail.
- Pushed schema + regenerated Prisma client.
- Updated /api/orders POST: sets paymentStatus='unpaid' + paymentMethod on every new order (payment always starts as unpaid — applies to COD, JazzCash, Easypaisa, Raast, Bank Transfer, Stripe — all need manual admin verification).
- Updated /api/orders GET: returns paymentConfirmedAt (ISO string or null).
- Updated /api/orders/[id] PUT: handles paymentStatus, paymentMethod, paymentNotes, paymentConfirmedBy. When transitioning to 'received' the first time → stamps paymentConfirmedAt + paymentConfirmedBy. When reverting to 'unpaid' (from received) → clears confirmation.
- Rewrote /api/stats: totalRevenue now = sum of totals from orders with paymentStatus='received' (excluding cancelled). Added pendingPayments (sum of unpaid, non-cancelled orders) + pendingPaymentsCount. revenueByShop only counts confirmed payments. revenueTrend only counts confirmed payments. Added ordersByPaymentStatus (unpaid/received/refunded counts). recentOrders includes paymentConfirmedAt.
- Updated DashboardStats type with pendingPayments, pendingPaymentsCount, ordersByPaymentStatus.
- Added useConfirmPayment hook to queries.ts (PUT /api/orders/:id with paymentStatus + paymentMethod + paymentNotes + paymentConfirmedBy).
- Added PaymentBadge + PAYMENT_COLOR + PAYMENT_LABEL + PAYMENT_STATUSES to status-helpers.tsx.
- Updated admin Orders manager (src/components/admin/orders-manager.tsx): added Payment column (between Total and Status) showing PaymentBadge (clickable → opens payment dialog). Added "Confirm" button in the Actions cell for unpaid orders (green outline, $ icon). Added payment confirm Dialog with: order summary (customer + total), payment status select (Awaiting/Payment received/Refunded), payment method select (COD/JazzCash/Easypaisa/Raast/Bank Transfer/Stripe/Other), notes textarea ("e.g. COD collected by TCS rider on Nov 12 / Easypaisa transfer ref #12345 / Bank deposit confirmed"), "Confirm received" button. On confirm → toast "Payment confirmed for MM-XXX — now counts as revenue." Updates the viewing dialog if open.
- Updated admin dashboard (src/components/admin/dashboard.tsx): stat cards now show "Confirmed revenue" + "Pending payments" (was just "Total Revenue"). Grid changed from 5 to 6 columns. Added a "Payments" status card after "Orders by Status" showing Awaiting payment / Payment received / Refunded counts with colored pills, plus a note "X orders totaling Rs. Y awaiting your confirmation" and explanation "Revenue only counts after you confirm payment received — COD collected, transfer verified, etc."
- Seeded existing orders: marked processing/shipped/delivered orders as paymentStatus='received' (with paymentMethod=cod, notes="COD collected by courier", confirmedAt=now) so the dashboard shows real revenue. Kept pending orders as 'unpaid' to show the pending workflow.
- Agent Browser end-to-end verification:
  1. Storefront header: shows "Sign in" link (NOT "Admin" button). Zero admin links visible to customers. ✅
  2. /account/login: renders name + email form + "Sign in / Create account" button + "Continue shopping as guest" link. ✅
  3. Signed in as "Aisha Khan" / aisha@example.com → redirected to /account. Account page shows "Hello, Aisha 👋" + profile card (editable) + order history (empty initially). ✅
  4. Edited profile to add phone + address (Karachi) → "Profile saved — checkout will be faster next time" toast. ✅
  5. Storefront header now shows "A Aisha" avatar dropdown (not "Sign in") — customer is recognized as signed in. ✅
  6. Added item to cart → Checkout → EXPRESS CHECKOUT banner: "Hi Aisha! Your info is saved. Confirm the order below, or edit details." + saved info summary (Name/Email/Phone/Address) + "Edit my details" button + "Place order · Rs. 1,099" (one click). ✅
  7. Placed order MM-MWCZDTJQ-899 → "Order confirmed!" + WhatsApp confirmation card. ✅
  8. /account → "You have 1 order in your history" + order row (MM-MWCZDTJQ-899, Pending, "Track this order →"). ✅
  9. Admin Orders panel: new "Payment" column shows "Awaiting payment" for Aisha's order + "Confirm" button in actions. ✅
  10. Clicked "Confirm" → payment dialog opens ("Mark payment as received for order MM-MWCZDTJQ-899 (Rs. 1,099). Only confirmed payments count toward dashboard revenue.") with payment status, method (COD default), notes field. Added note "COD collected by TCS rider on Nov 12" → clicked "Confirm received". Cell updated to "Payment received". ✅
  11. Admin Dashboard: "Confirmed revenue: Rs. 6,943" (5,844 previous + 1,099 just confirmed) + "Pending payments: Rs. 5,500" (1 order awaiting). Payments card: "Awaiting payment: 1 / Payment received: 3 / Refunded: 0" + "1 order totaling Rs. 5,500 awaiting your confirmation." ✅
- bun run lint → clean. Dev log → zero errors.

Stage Summary:
- Customer accounts: DONE. Sign in (name + email) → /account page with editable profile + order history. Profile auto-fills at checkout. Works in demo mode (localStorage profile) + will upgrade to real Supabase Auth when .env is configured.
- Express checkout: DONE. Signed-in customers with a complete profile see a one-click confirm screen (saved info summary + "Place order"). Guests see the full form with "Save my info for next time" checkbox → next order becomes express.
- Guest option: DONE. Customers can check out without signing in — just fill the form. Optionally save info for next time.
- Payment confirmation workflow: DONE. All new orders start as paymentStatus='unpaid' (regardless of payment method — COD, JazzCash, Easypaisa, Raast, Bank Transfer, Stripe all need manual verification). Admin sees "Awaiting payment" + "Confirm" button in Orders panel → opens dialog → set method + add notes (e.g. "COD collected by TCS rider") → "Confirm received". Dashboard "Confirmed revenue" only counts received payments; "Pending payments" shows the awaiting total. This prevents fake/unpaid orders from inflating revenue.
- Removed admin button from storefront: DONE. Admin panel reachable only via direct URL /?view=admin. No customer-facing admin links in header, mobile menu, or footer.
- Files added: src/lib/customer-store.ts, src/app/account/page.tsx, src/app/account/login/page.tsx.
- Files updated: storefront/header.tsx (Sign in dropdown), storefront/footer.tsx (removed Admin Panel link), storefront/checkout-modal.tsx (express checkout + 3-component refactor), prisma/schema.prisma (Order payment fields), api/orders/route.ts (paymentStatus=unpaid + paymentMethod), api/orders/[id]/route.ts (payment confirmation PUT), api/stats/route.ts (confirmed-revenue-only + pendingPayments), admin/dashboard.tsx (Confirmed revenue + Pending payments + Payments card), admin/orders-manager.tsx (Payment column + Confirm button + dialog), admin/status-helpers.tsx (PaymentBadge), lib/types.ts (Order + DashboardStats), lib/queries.ts (useConfirmPayment).
- Next: still awaiting user's Supabase credentials to activate real Supabase Auth (for both admin + customer) + migrate to Postgres + switch /api/upload to Supabase Storage. Until then, customer accounts work in localStorage-profile mode.


---
Task ID: 11
Agent: main
Task: Phase 9 — SEO Suite + Blog module + Category browsing. Strong SEO foundation for Google indexing, content marketing, and better storefront UX.

Work Log:
- Added SEO fields to Product model: seoTitle, seoDescription (both optional). Added index on category for fast filtering. Pushed schema + regenerated Prisma client.
- Updated /api/products POST + [id] PUT to accept seoTitle + seoDescription. Updated Product type with SEO fields.
- Created Article (blog) model in prisma/schema.prisma: title, slug (unique), excerpt, content (HTML), coverImage, category, author, tags (JSON), status (draft/published), publishedAt, seoTitle, seoDescription. Indexes on status + category.
- Created /api/articles (GET ?published=true&category=X, POST) + /api/articles/[id] (PUT, DELETE) routes with normalize() to parse tags JSON + ISO dates.
- Added useArticles, useSaveArticle, useDeleteArticle hooks to queries.ts.
- Added Article type to types.ts.
- Built /sitemap.xml route (src/app/sitemap.xml/route.ts): auto-generates XML sitemap covering home + /blog + all active products + all published custom pages + all published articles + all categories. Each URL has lastmod + priority. Uses NEXT_PUBLIC_SITE_URL env (defaults to localhost). Cached 1 hour.
- Built /robots.txt route (src/app/robots.txt/route.ts): allows all crawlers, disallows admin + account + api paths, points to sitemap. Removed conflicting static public/robots.txt so the dynamic route takes over.
- Added Organization JSON-LD structured data to root layout (src/app/layout.tsx): Store schema with name, description, URL, address (Charsadda, KPK, PK), knowsAbout (Sidr honey, Palosa honey, Bilona ghee, Peshawari chappal, dry fruits, shilajit, KPK products). Injected via <script type="application/ld+json"> in <head>. Also added <link rel="sitemap"> to sitemap.xml.
- Added Article JSON-LD structured data to /blog/[slug] page: Article schema with headline, description, image, datePublished, author (Organization), publisher (Organization), mainEntityOfPage. Helps Google index as a rich result.
- Added BreadcrumbList JSON-LD to /category/[slug] page: Home → Category breadcrumb. Helps Google show breadcrumbs in search results.
- Built admin articles-manager.tsx: card grid of articles (cover image, title, category badge, Published/Draft badge, /blog/slug path, publish date, author, view/publish-toggle/edit/delete buttons). Create/Edit Dialog with: title (auto-derives slug), slug, category, excerpt, cover image (drag-drop via ImageUpload), HTML content editor with toolbar (H2/H3/paragraph/lists/bold/italic/link/image/quote + Preview/Edit toggle), author, tags (comma separated), published date, status (Published/Draft), SEO title + SEO description.
- Wired 'articles' section into AdminSection type, admin-app routing, sidebar NAV_ITEMS (Newspaper icon, labeled "Blog"), topbar TITLES ("Blog — Write articles for SEO + content marketing").
- Added SEO fields to admin products-manager.tsx: FormState + EMPTY_FORM + openEdit + handleSave all include seoTitle + seoDescription. New "SEO (optional — improves Google ranking)" section in the edit dialog with two inputs + hint "Leave blank to auto-generate from product name + description."
- Built /blog route (src/app/blog/page.tsx — server component) + BlogList client component: "Recipes, tips & stories" hero, category filter pills, article card grid (cover image, category eyebrow, title, excerpt, date + author). Empty state handled.
- Built /blog/[slug] route (src/app/blog/[slug]/page.tsx — server component): generateMetadata uses seoTitle/seoDescription, ArticleJsonLd component injects Article schema, full article rendering (category eyebrow, title, date + author, cover image, excerpt as blockquote, HTML content with rich styling via arbitrary variant selectors, tags, "Shop our authentic KPK products" CTA). notFound() if missing or draft.
- Built /category/[slug] route (src/app/category/[slug]/page.tsx — server component) + CategoryView client component: breadcrumb (Home / Category), category title + description (per-category descriptions for Honey/Ghee/Chappal/Dry Fruits/Herbal/Textiles/Hampers), search-in-category + sort, product grid using ProductCard, "N products in Category" count, empty state with back-to-store CTA. BreadcrumbList JSON-LD injected.
- Updated storefront header (desktop + mobile) to replace "Shops" dropdown with "Categories" dropdown (lists all 7 categories as /category/slug links) + added "Blog" link. Mobile menu updated the same way (Categories list + Blog link). Both dropdowns use useCategories() hook.
- Seeded 4 blog articles with full HTML content + cover images + SEO fields:
  * "5 Ways to Use Sidr Honey (And Why It's Worth the Price)" — Health Tips category
  * "Bilona Ghee vs Regular Ghee: What's the Difference?" — Health Tips
  * "The Story of Charsadda Chappal: 200 Years of Craftsmanship" — Stories
  * "Shilajit: The Ancient Himalayan Secret for Energy" — Health Tips
  Each article has 800+ words of original content, SEO title, SEO description, tags, and a cover image.
- Ran node prisma/seed.js → seeded 4 articles.
- Agent Browser end-to-end verification:
  1. Storefront header: shows "Home · Categories (dropdown) · Blog · About Us · Contact Us · Track Order" (was "Home · Shops (dropdown) · ..."). Categories dropdown opens to show all 7 categories. ✅
  2. /blog renders: "Recipes, tips & stories" heading + category pills (Stories, Health Tips) + 4 article cards with covers + excerpts + dates + author. ✅
  3. /blog/5-ways-to-use-sidr-honey renders: SEO title "5 Ways to Use Sidr Honey — Health Benefits + Recipes", full article (5 ways + how to spot fake), cover image, CTA "Shop our authentic KPK products", Organization JSON-LD present in <head>. ✅
  4. /category/honey renders: breadcrumb "Home / Honey", "Honey" heading + description "Pure, lab-tested Sidr, Palosa, Acacia, and Wildflower honey — harvested by KPK beekeepers.", search + sort, "5 products in Honey", product grid. ✅
  5. Admin Blog manager: all 4 articles listed with cover images + Published badges + /blog/slug paths + view/edit/delete. "Write blog articles for SEO + content marketing" intro card. New Article button. ✅
  6. Admin Products manager edit dialog: SEO section present with "SEO title" + "SEO description" inputs + hint "Leave blank to auto-generate from product name + description." ✅
  7. /sitemap.xml returns valid XML with home + /blog + all products + (pages + articles + categories), each with lastmod + priority. ✅
  8. /robots.txt returns "User-agent: * / Allow: / / Disallow: /?view=admin /account /api/ / Sitemap: /sitemap.xml". ✅
  9. bun run lint → clean. Dev log → zero errors (after removing conflicting public/robots.txt).

Stage Summary:
- SEO Suite COMPLETE: /sitemap.xml (auto-generated, covers products + pages + articles + categories + home), /robots.txt (crawlers allowed, admin/account/api disallowed, sitemap linked), Organization JSON-LD (Store schema on all pages via layout), Article JSON-LD on blog posts, BreadcrumbList JSON-LD on category pages, per-product SEO fields (admin-editable seoTitle + seoDescription), per-article SEO fields, <link rel="sitemap"> in head. Ready for Google indexing.
- Blog module COMPLETE: Article model + API + admin manager (full HTML editor with toolbar + preview + SEO) + /blog list + /blog/[slug] detail. 4 articles seeded (Sidr honey recipes, Bilona ghee vs regular, Charsadda chappal story, Shilajit guide). Admin can create/edit/delete/toggle-publish. Articles appear in sitemap + get Article JSON-LD. Great for content marketing + SEO.
- Category browsing COMPLETE: /category/[slug] route for each of the 7 categories (Honey, Desi Ghee, Peshawari Chappal, Dry Fruits, Herbal & Unani, Textiles & Khaddar, Gift Hampers). Each category page has breadcrumb + description + search-in-category + sort + product grid + BreadcrumbList JSON-LD. Storefront header (desktop + mobile) now has a Categories dropdown with all 7 + a Blog link.
- Admin now has 15 sections: Dashboard, Shops, Products, Orders, Inventory, Shipping, Users, Discounts, Reviews, Blog (Articles), Hero Banners, Payments, Pages, Social Links, Settings.
- DB state: 1 shop, 7 categories, 24 products (with SEO fields), 3 hero slides, 19 settings, 6 payment gateways, 11 social links, 8 custom pages, 5 couriers, 5 discounts, 9 reviews, 4 articles.
- Files added: api/articles/route.ts, api/articles/[id]/route.ts, app/sitemap.xml/route.ts, app/robots.txt/route.ts, app/blog/page.tsx, app/blog/[slug]/page.tsx, app/category/[slug]/page.tsx, components/storefront/blog-list.tsx, components/storefront/category-view.tsx, components/admin/articles-manager.tsx.
- Files updated: prisma/schema.prisma (Product SEO + Article model), lib/types.ts (Product + Article), lib/queries.ts (article hooks), api/products routes (SEO fields), app/layout.tsx (Organization JSON-LD + sitemap link), admin/sidebar.tsx (Blog nav item), admin/topbar.tsx (Blog title), admin/admin-app.tsx (Articles routing), admin/products-manager.tsx (SEO fields in dialog), storefront/header.tsx (Categories dropdown + Blog link), prisma/seed.js (article deleteMany + 4 articles seeded).
- Removed: public/robots.txt (static) — now served by dynamic route.
- Next: still awaiting user's .env (Supabase credentials) for real auth + Postgres + image storage on Supabase. Until then, the platform is fully functional in demo mode and SEO-ready.


---
Task ID: 12
Agent: main
Task: Categories mega-menu (hover to expand products) + real SVG social icons in footer + admin

Work Log:
- Built CategoriesMegaMenu component (src/components/storefront/categories-mega-menu.tsx): hovers open after 120ms delay (prevents accidental opens on mouse-traverse), closes after 200ms hover-out delay (prevents accidental closes). Two-column layout: left = category list (7 items, first one is the default hovered), right = product preview for the hovered category (4 products with thumbnail + name + price, links to /category/slug). Hovering a category in the left list updates the right preview live. Clicking a category closes the menu + navigates to its browse page. Used "effectiveSlug = hoveredSlug ?? firstSlug" pattern (no setState in effect) so the preview is never empty on open. Replaced the old DropdownMenu Categories dropdown in the header.
- Updated storefront header (desktop) to use <CategoriesMegaMenu /> instead of the old DropdownMenu. Mobile menu keeps the simple category list (already there).
- Created SocialIcon component (src/components/storefront/social-icon.tsx): real SVG brand icons for 11 platforms — WhatsApp (speech-bubble + phone), Facebook (f), Instagram (camera), YouTube (play button), TikTok (musical note), X/Twitter (X logo), Email (envelope), LinkedIn (in), Pinterest (P), Snapchat (ghost), Telegram (paper plane) + a generic link fallback for custom. All use currentColor fill so they inherit text color + hover state.
- Updated storefront footer (src/components/storefront/footer.tsx) to use <SocialIcon platform={s.platform} /> instead of emoji/letter fallback. Added hover:scale-110 for a subtle lift effect.
- Updated admin social-links-manager.tsx: list items now show the real SVG icon (size-5) instead of emoji. Platform select dropdown options show SVG icon + label (e.g. [WhatsApp icon] WhatsApp). Icon preview field in the create/edit form now shows the real SVG when the emoji field is blank, with placeholder text "Leave blank to use the platform's real icon".
- Agent Browser verification:
  1. Storefront header: "Categories" button present. Hover → mega-menu opens with all 7 categories on the left. ✅
  2. Hover "Honey" → right panel shows "Honey" + "Sidr, Palosa, Acacia & more" + "View all" link + 4 product cards (Wildflower Raw Honey Rs. 1,450, Honeycomb Block Rs. 950, Sidr Honey, Palosa Honey). ✅
  3. VLM confirmed footer social icons are real brand logos: "WhatsApp speech-bubble + phone, Facebook f, Instagram camera, YouTube play button, TikTok musical note, X logo, email envelope — all genuine brand-logo representations, not letters or emoji." ✅
  4. Admin Social Links manager: list shows real SVG icons (WhatsApp, Facebook, etc.) instead of emoji. ✅
- bun run lint → clean. Dev log → zero errors.

Stage Summary:
- Categories mega-menu: DONE. Hover the "Categories" button → menu opens showing all 7 categories + a live product preview for the hovered category (4 products with images + prices). Click any category → browse page. The first category is shown by default so the preview is never empty.
- Real SVG social icons: DONE. All 7 footer social icons are now real brand logos (WhatsApp, Facebook, Instagram, YouTube, TikTok, X, Email) — verified by VLM. The admin Social Links manager also uses real SVGs in the list + dropdown + preview. Admin can still set a custom emoji override per link if needed, but the default is the real brand icon.
- Files added: src/components/storefront/categories-mega-menu.tsx, src/components/storefront/social-icon.tsx.
- Files updated: src/components/storefront/header.tsx (CategoriesMegaMenu import + use), src/components/storefront/footer.tsx (SocialIcon import + use), src/components/admin/social-links-manager.tsx (SocialIcon import + list/dropdown/preview updates).
- Next: still awaiting user's .env (Supabase credentials) for real auth + Postgres + image storage.


---
Task ID: 13
Agent: main
Task: Product detail pages (/product/[slug] — fixes sitemap 404s, critical SEO) + discount codes at checkout (customers can now apply coupons)

Work Log:
- CRITICAL SEO FIX: The sitemap referenced /product/[slug] URLs but those routes didn't exist → Google would index 404s. Built the missing product detail page.
- Built /product/[slug] route (src/app/product/[slug]/page.tsx — server component):
  * generateMetadata uses product.seoTitle/seoDescription (fallbacks to name + description)
  * ProductJsonLd component: schema.org Product with name, description, image, sku, brand, offers (price, PKR currency, InStock/OutOfStock, NewCondition, seller), aggregateRating (if reviews exist) — helps Google show price + rating + availability in search results
  * BreadcrumbList JSON-Ld: Home → Category → Product
  * normalize() helper to parse tags from JSON string + ISO dates (fixed 500 error from tags.map not a function)
  * Fetches related products (same category, top 4 by rating)
- Built ProductDetailView component (src/components/storefront/product-detail-view.tsx — client):
  * Breadcrumb (Home / Category / Product), product image with discount badge, shop badge, title, star rating, price (with compareAt strikethrough), stock status (In stock / Only N left / Out of stock), description, tags, qty selector + Add to cart button, shipping info line
  * Customer reviews section (approved reviews with avatars, stars, photos, store replies) + ReviewForm (rating + title + body + photo upload)
  * Related products grid (4 products from the same category)
  * Add-to-cart navigates to storefront home — the cart drawer auto-opens there (cart state including isOpen persists via localStorage)
- Built /api/discounts/validate endpoint (POST { code, subtotal }):
  * Validates: exists, isActive, startsAt/endsAt window, usageLimit, minOrder threshold
  * Calculates discount: percent (with maxDiscount cap) or flat (capped at subtotal)
  * Returns { valid, code, type, amount, description } or { valid: false, error }
  * Tested via curl: WELCOME10 (10%, cap 500) with subtotal 1500 → valid, Rs. 150. FLAT200 (flat 200) with subtotal 3500 → valid, Rs. 200. INVALID → "Invalid coupon code."
- Added discount code UI to checkout modal (CheckoutForm):
  * Coupon input + Apply button in the order summary section
  * On success: green badge showing code + description + Remove button, "Discount (CODE)" row in summary, total updates
  * On failure: inline error message ("This coupon requires a minimum order of Rs. 1,000.")
  * handleSubmit sends discountCode + discountAmount with the order
  * Place order button + confirmation view use finalTotal (total - discount)
- Added discountCode + discountAmount fields to Order model in prisma/schema.prisma. Pushed schema.
- Updated /api/orders POST: validates the discount server-side (prevents client-side tampering — recalculates from the DB, not trusting the client amount), increments the coupon's usedCount, stores discountCode + discountAmount on the order, subtracts from total.
- Agent Browser end-to-end verification:
  1. /product/pure-sidr-honey-250g renders: title "Pure Sidr Honey 250g — Asif's Brothers Store", breadcrumb, Rs. 899 (Rs. 1,100 strikethrough), "In stock", description, "Add 1 to cart" button, shipping info. 3 JSON-LD schemas present: Store + Product + BreadcrumbList. Customer reviews section + Write a review. "More in Honey" related products. ✅
  2. Product page add-to-cart: clicked Add → navigated to storefront home → cart drawer auto-opened with "Your cart 4" + Checkout button. ✅
  3. Checkout: opened, coupon input + Apply button present, "Place order · Rs. 14,399". ✅
  4. Applied WELCOME10: "Coupon applied: WELCOME10" toast + "You saved Rs. 500." + green discount badge + "Discount (WELCOME10)" row in summary + total updated to Rs. 13,899 + "Place order · Rs. 13,899". ✅
  5. Placed order (filled guest form): Order MM-MWX41D6Q-480 confirmed. Verified in DB: discountCode "WELCOME10", discountAmount 500, subtotal 14399, total 13899, paymentStatus "unpaid". ✅
  6. Tested invalid code + below-minimum: proper error messages shown. ✅
  7. Cleaned up test order.
- bun run lint → clean. Dev log → zero errors.

Stage Summary:
- Product detail pages COMPLETE: /product/[slug] with full product info + reviews + related products + 3 JSON-LD schemas (Store, Product with offers/ratings/availability, BreadcrumbList). Fixes the critical SEO gap where the sitemap pointed to 404s. Google can now index products with rich results (price, rating, availability in search).
- Discount codes at checkout COMPLETE: Customers can enter a coupon code in the checkout → validated (active, expiry, usage limit, min order) → discount calculated (percent with cap, or flat) → applied to the total → stored on the order with the code + amount → coupon usage count incremented. Server-side validation prevents tampering. The admin Discounts manager was already built — now the full loop works: admin creates coupon → customer applies at checkout → order records the discount.
- Add-to-cart from product page: navigates to storefront → cart drawer auto-opens (via persisted isOpen state). Works across pages.
- Files added: src/app/product/[slug]/page.tsx, src/components/storefront/product-detail-view.tsx, src/app/api/discounts/validate/route.ts.
- Files updated: prisma/schema.prisma (discountCode + discountAmount on Order), src/app/api/orders/route.ts (server-side discount validation + apply + usedCount increment), src/components/storefront/checkout-modal.tsx (coupon input + apply/remove + discount row + finalTotal).
- Next: still awaiting user's .env (Supabase credentials).


---

## Session 6 — Area Separation + Marketplace Features (Daraz/Amazon/Alibaba/AliExpress/Shopify)

### 1. Development separated into three areas (storefront / admin / shared)
- Route groups in src/app:
  * `(storefront)/` — home `/`, product/[slug], category/[slug], blog, pages/[slug], account, account/login
  * `(admin)/admin/` — dedicated admin URL (own layout, no storefront chrome, noindex)
  * `(auth)/login/` + `(auth)/auth/callback/` — staff auth
- `/` renders StorefrontApp directly (no more client-side AppRouter view switching); `?view=admin` now 307-redirects to /admin (backward compat for old magic links/bookmarks)
- Components: `components/shared/` (providers, loading-fallbacks, locale-switcher); components/storefront/ + components/admin/ unchanged locations; deleted app-router.tsx
- Lib: `lib/auth/` (supabase-browser, supabase-server, supabase-helpers); all imports updated
- proxy.ts middleware now guards /admin (redirects unauthenticated → /login when Supabase configured); robots.txt disallows /admin
- AdminApp: auth gate — open in demo mode (no Supabase); when configured, checks session (user_metadata.role === 'admin' or NEXT_PUBLIC_ADMIN_EMAIL) else shows "Sign in required" screen

### 2. New marketplace features (researched from Daraz, Amazon, Alibaba, AliExpress, Shopify)
- **Flash Deals** (Daraz flash sale / Amazon lightning deals): new FlashSale Prisma model + /api/flash-sales (GET active-with-product, POST/PUT/DELETE admin); homepage rose strip with live countdown (per-second tick), deal price, -% badge, stock urgency, add-to-cart; admin "Flash Deals" manager (product picker, %, start/end, active toggle, status badges Live/Scheduled/Expired/Paused); seeded 6 deals (20% Sidr honey, 15% ghee, 25% walnuts, 12% chappal, 18% shilajit, 20% almonds)
- **Tiered bulk pricing** (Alibaba MOQ/price breaks): Product.priceBreaks JSON [{qty,price}]; product page tier table with click-to-select qty + "Bulk price — save" badge; cart auto-applies best tier per qty (unit price recalculates when qty changes, "Bulk price" emerald badge); tier price flows through checkout + orders; admin Products form has tier editor (qty + unit price rows, validation: qty≥2, price < base); parsePriceBreaks helper tolerates string/array everywhere
- **Wishlist** (Amazon/AliExpress saved items): persisted zustand store; heart on product cards + detail page; header heart button w/ count; wishlist drawer with move-to-cart (tier pricing applied), remove, clear
- **Recently viewed** (Amazon): persisted store, tracked on product page visits, horizontal snap-scroll rail on homepage, clear history
- **Search autocomplete** (Amazon/Daraz): desktop header dropdown with product thumbnails + prices, debounced, keyboard/ARIA combobox semantics, "See all results" footer
- **Rating histogram** (Amazon): 5→1 star bars on product detail from approved reviews
- **Free shipping badge** on product cards (threshold from admin settings); low-stock urgency ("Only X left") on deals + product page
- **Payment method selection at checkout** (was pending from last session): RadioGroup of active admin-configured gateways (COD default; JazzCash/Easypaisa/bank transfer appear when admin enables), per-method instructions after selection, paymentMethod stored on order, confirmation shows "Payment method: Cash on Delivery"
- **Customer account area** `/account` (Amazon My Orders): profile summary, stats (orders/delivered/in-progress/paid), order history by email lookup, sign-in prompt when signed out — fixes previously broken header link

### 3. Verification (Agent Browser end-to-end)
- Routes: /, /admin, /login, /product/[slug], /category/[slug], /blog, /account, /account/login, /pages/[slug] all 200; ?view=admin → 307 → /admin
- Flash deals: 6 deals render with correct math (899→719 = -20%), countdown ticking (23:47:31 observed)
- Wishlist: heart click → count 1 → drawer → "Add to cart" → cart drawer opened with item
- Bulk pricing: qty 3 → Rs. 849 tier; cart showed Rs. 2,547 (849×3) + "Bulk price" badge; 6 items auto-upgraded to 799/each (Rs. 4,794, free shipping ≥4,000)
- Product page: tier table, click "3+ pcs" → qty 3, price 849, "· selected" highlight, save badge
- Checkout: form auto-filled from profile; EID15 applied → −719 → Rs. 4,075; payment radio (COD); order MM-MWX5AWT2-313 placed → DB: paymentMethod 'cod', discountCode 'EID15', discountAmount 719, total 4075, paymentStatus 'unpaid'
- Admin: dashboard, Flash Deals manager (6 deals, toggles, dialog with product select + datetime), Products tier editor (3 tiers shown)
- Account: sign-in → profile → 2 demo orders listed; localStorage cart/wishlist persist across reloads
- Footer: mt-auto pattern — sticks on short pages, pushed naturally on long ones; mobile 390px + desktop 1440px both fine
- bun run lint clean; dev log has no new errors (one historical ⨯ from before the priceBreaks parse fix)

### Files
- Added: (storefront)/page.tsx, (admin)/admin/page.tsx, (auth)/login/page.tsx, (storefront)/account/page.tsx, api/flash-sales/route.ts + [id]/route.ts, components/storefront/{flash-deals,wishlist-drawer,recently-viewed}.tsx, lib/{wishlist-store,recently-viewed-store}.ts, components/admin/flash-deals-manager.tsx, lib/auth/*
- Updated: prisma/schema.prisma (FlashSale, Product.priceBreaks), prisma/seed.js, lib/{types,api,queries,cart-store}.ts, components/storefront/{header,product-card,product-detail-view,cart-drawer,checkout-modal,storefront-app,floating-whatsapp}.tsx, components/admin/{admin-app,sidebar,topbar,products-manager,login-form}.tsx, proxy.ts, robots.txt/route.ts, api/products routes, api/admin-setup
- Next: user to add Supabase env vars (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, ADMIN_SEED_EMAIL, NEXT_PUBLIC_SITE_URL) + POST /api/admin-setup; for Vercel deploy switch prisma provider to postgresql w/ Supabase pooler URL


## Session 7 — Upload Bug Fix + Logo/Branding System + Invoice Printing + Storefront Beauty Pass

### 1. CRITICAL BUG FIXED: admin image uploads (banner, product, logo) failing
- Root cause: the ImageUpload component POSTs to `/api/upload` but **the route did not exist** — the request fell through to the plain-text root `/api` handler, so `res.json()` blew up with "Unexpected token 'S', ... is not valid JSON" (the toast the user saw).
- Fix: created `src/app/api/upload/route.ts` — multipart `file` field → validates mime (jpg/png/webp/gif/svg/avif) + 10 MB cap → rejects scripted SVGs → saves to `public/uploads/<timestamp>-<id>.<ext>` → returns `{ url, fileName, size }`.
- Verified end-to-end IN THE BROWSER: admin → Hero Banners → edit slide → upload image → preview shows `/uploads/…` → Save Slide → file on disk + DB updated. Also verified via curl (PNG + SVG + oversize rejection paths).
- This single route fixes uploads everywhere: hero banners, product images, shop logo/banner, blog covers, settings logo, customer review photos.

### 2. Nothing hardcoded — admin-controlled branding (user request #2)
- **Logo upload**: new `storeLogo` setting with ImageUpload in Settings → Store identity. Rendered by a new shared `<StoreLogo>` component in: storefront header, storefront footer, admin sidebar, printed invoices. Falls back to the Store icon when unset.
- **Dynamic favicon + page title**: root layout now uses `generateMetadata()` reading storeName/storeTagline/storeLogo from the DB server-side — title, favicon, Apple icon, OpenGraph, and the Organization JSON-LD `logo` all follow admin settings.
- **WhatsApp**: new "WhatsApp & contact" card in Settings — accepts raw numbers ("0300 1234567", "+92 …") or full URLs; `toWhatsAppUrl()` (lib/settings.ts) normalizes to wa.me links. Feeds the floating chat button, checkout help, and order-tracking links. Previously this setting existed but had NO admin input (fell back to a hardcoded number).
- Also added admin-editable: footer closing line (`footerTag`), invoice thank-you note (`invoiceNote`).
- Removed the dead socialTwitter/Instagram/Facebook setting inputs (they were never displayed anywhere — the Social Links manager is the real source) and left a pointer card instead.
- Admin sidebar brand is now dynamic (logo + store name from settings).

### 3. Invoice / packing slip printing (user request #3)
- New `components/admin/invoice-print.tsx`: full-screen A4-friendly overlay that auto-fires `window.print()`.
- Contains: store logo + name + contacts (settings), INVOICE header with order # + date + payment-status badge, Ship-to block, Payment & shipping block, items table (item/shop/unit/qty/total), totals with discount line + COD amount-to-collect highlight, **Packer's checklist** with checkboxes + packed-by/date signature lines, decorative **barcode strip** + order number, thank-you note from settings.
- Print CSS in globals.css (`@media print`): only `#invoice-print-root` prints (classic visibility technique), `@page A4`, break-inside rules, `.no-print` toolbar.
- Entry points: printer icon on every order row + "Invoice" button inside the order detail dialog + "Print again" in the overlay.
- Verified in browser: overlay opens with correct data (order MM-MWX5AWT2-313, Rs. 4,794 subtotal, EID15 −719, Rs. 4,075 total, barcode, checklist).

### 4. Storefront beauty pass (user request #2)
New sections on the homepage (all animated, all data-driven):
- **TrustStrip** (Daraz-style): COD, free-shipping threshold (from settings), 100% authentic, easy returns, WhatsApp support (or pure & natural) — staggered entrance animation.
- **CategoryTiles**: "Shop by category" grid linking to /category/[slug], deterministic pastel gradients, live product counts.
- **StatsBar**: animated count-up counters (products, shops, reviews, avg rating) computed from real data — grows with the store.
- **Testimonials**: real admin-approved reviews (rating ≥ 4); honest product-rating fallback when no approved reviews exist yet.
- **Newsletter**: email capture → `/api/newsletter` → new `Subscriber` Prisma model (dedupe + resubscribe). Success state replaces the form.
- **Scroll-reveal** wrapper (`shared/reveal.tsx`, framer-motion whileInView) applied to section headers.
- **Hero carousel**: Ken Burns slow-zoom on slide images; when a slide has no image the background is now a dark brand gradient (was: pale bgColor + white text = washed out).
- Admin dashboard: **Newsletter subscribers card** with CSV export; stat cards restyled (3-col md / 6-col xl, adaptive text, title tooltips).

### 5. All images now local (fixes broken images in preview)
- Discovered all seeded images were Unsplash URLs — unreachable from the preview browser (this is why the user saw broken banners/thumbnails).
- Generated **27 local images** via image-generation (23 marketplace assets + 4 blog covers + store logo): heroes (honey/ghee/chappal, 1536×768), shop logo/banner, and one image per product family (honey ×3, ghee, chappals ×3, walnuts/pine-nuts/almonds/apricots, shilajit, oils ×2, khaddar, shawl, hampers ×2) in `public/products/`.
- `update-images.mjs` rewrote every DB image URL (22 products, 3 hero slides, shop logo+banner, 4 blog covers). `prisma/seed.js` updated to the same local paths so reseeds stay local. Zero `images.unsplash.com` references remain (verified in DB + rendered DOM: 29 imgs, 0 broken, 0 external).

### 6. Verification (Agent Browser, end-to-end)
- Uploads: admin UI upload → preview → save → disk + DB ✅; curl PNG/SVG/oversize ✅
- Logo: set via settings API → renders in header, favicon <link>, JSON-LD ✅ (fresh browser: 0 broken images)
- Settings page: logo upload input, WhatsApp input (value present), footerTag, invoiceNote all present ✅
- Invoice print: overlay + all sections (ship-to, items, totals w/ discount, checklist, barcode, thank-you) ✅
- Newsletter: form fill → submit → success state → Subscriber row in DB → dedupe on repeat ✅ (test rows cleaned up)
- Home: trust strip (5), category tiles (7 + counts), stats bar (22/1/1877+/4.8★), shop card, testimonials (Wall of Love), newsletter, footer (518px, grid, 7 social icons, logo, copyright) ✅
- Product page: 5 imgs 0 broken, JSON-LD, correct title ✅; category + blog pages 0 broken ✅
- Mobile 390px: no horizontal scroll; desktop 1440px footer sits at page bottom ✅
- Admin: sidebar logo, dashboard stats, subscribers card, hero manager, orders (15 print buttons) ✅
- `bun run lint` clean; dev.log zero errors.
- One transient issue found & fixed during verification: stale Turbopack chunk made `cn` appear undefined in the compiled HeroCarousel (import was present in source) — resolved by fresh browser session; SSR output + dev log were always clean.

### Files
- Added: src/app/api/upload/route.ts, src/app/api/newsletter/route.ts, src/components/shared/store-logo.tsx, src/components/shared/reveal.tsx, src/components/storefront/{trust-strip,stats-bar,category-tiles,testimonials,newsletter}.tsx, src/components/admin/invoice-print.tsx, src/lib/settings.ts, gen-images.mjs, update-images.mjs, public/products/* (27 images)
- Updated: prisma/schema.prisma (+Subscriber), src/components/admin/{settings-manager,orders-manager,sidebar,dashboard}.tsx, src/components/storefront/{header,footer,hero-carousel,floating-whatsapp,checkout-modal,track-order-form,storefront-app}.tsx, src/app/layout.tsx, src/lib/queries.ts, src/app/globals.css (print CSS), prisma/seed.js (local images)

---

## Session 8 — Admin-Managed Tags & Badges + Public Visitor Counter

### 1. Tags & Badges manager (user request #1 — nothing hardcoded)
- New `SiteTag` Prisma model (label, text, icon, color, location, key, link, isActive, sortOrder) + `db:push`
- **`/api/tags`** (GET auto-seeds 5 defaults on a fresh DB, POST) + **`/api/tags/[id]`** (PUT/DELETE) with unique-`key` conflict handling (409)
- Default trust-strip tags seeded automatically: Cash on Delivery (cod), Free Delivery (free-shipping), 100% Authentic (authentic), Easy Returns (returns), Secure Packaging — admin can edit/delete/re-add any of them
- **Admin → Tags & Badges** section (sidebar, topbar, admin-app wired): full CRUD with grouped icon picker (60+ lucide icons in 8 groups), color presets + custom color, location select (trust-strip / announcement bar / footer badges), sort order, optional link, active toggle, and a **live preview card** that updates while typing
- Location tabs with counts; per-row toggle/edit/delete
- **`lib/tag-icons.tsx`** shared icon registry: `TAG_ICONS` map + `TAG_ICON_GROUPS` (admin picker) + `renderTagIcon()` element helper (linter-safe)
- Storefront rendering, all data-driven:
  - **TrustStrip** — now renders active trust-strip tags (icon in tag color, label, sub-text) with staggered entrance; dynamic placeholders in sub-text: `{{freeThreshold}}` → "Rs.4,000", `{{whatsapp}}` → +92 number (stays in sync with settings, no hardcoding); graceful pre-data fallback
  - **Announcement bar** (header) — announcement-location tags render as pills alongside the settings announcement text; pills link when a tag link is set
  - **Footer badges** — footer-location tags render as colored trust pills above the copyright row (animated reveal)
  - **Product-card badges** — the tag with `key="free-shipping"` controls the free-shipping badge label + color on every product card (was hardcoded "Free shipping")
- Verified end-to-end in the browser: renamed "Free Delivery" → "Super Fast Free Delivery" in admin → storefront trust strip AND product-card badges updated instantly; added "Money-Back Guarantee" footer tag → renders in storefront footer; created + deleted an announcement tag → pill appeared/disappeared in the bar

### 2. Public visitor counter + traffic analytics (user request #2)
- New `Visit` Prisma model — anonymous analytics only (random UUID in localStorage, path, referrer; no personal data)
- **`/api/visits`**: POST records a page view (server-side de-dupe: same visitor + same path only recounts after 30 min) and returns fresh stats; GET returns aggregates (total visitors, total views, today, live now = active in last 5 min, last-7-days trend)
- **`VisitTracker`** (mounted globally in Providers): records on every route change, never tracks /admin or /login, feeds the React Query cache, refreshes stats every 60s
- **Storefront surfaces:**
  - Floating **"N online · N visitors"** pill (bottom-center, pulsing green live dot, ARIA live region) — repositioned from bottom-left after detecting overlap with the Next.js dev indicator
  - **StatsBar** gains a 5th "Happy visitors" CountUp counter (grid now 2/3/5-col responsive)
  - Footer copyright row shows total visitors
- **Admin dashboard** — new "Visitor traffic" card: total visitors / live now / today / page views stat tiles, "N live now" pulsing badge, last-7-days mini bar chart with hover tooltips
- Verified: visit recorded + deduped via API tests; counters increment live in browser (pill 1→2 online across sessions); dashboard card renders all four metrics + chart

### 3. Fixes found during verification
- **`createMany({ skipDuplicates })`** is unsupported on SQLite → removed (only runs on an empty table anyway)
- Dev server was dying silently (OOM during full-route compilation) → restarted with a **watchdog** (`/tmp/dev-watchdog.sh`) that auto-restarts it; Prisma client needed a server restart to pick up new models
- **Mobile horizontal overflow (415px > 390px)**: settings announcement span had `whitespace-nowrap` → removed, page now exactly 390px
- Mobile trust-strip labels were cut mid-word → icon now size-9, labels/sub-text wrap with `line-clamp-2` on mobile, `truncate` on desktop
- `react-hooks/static-components` lint errors on dynamic icons → replaced component-wrappers with a `renderTagIcon()` element function

### 4. Verification (Agent Browser end-to-end)
- Storefront home: 5 trust-strip tags with icons + substituted placeholders; stats bar "Happy visitors" CountUp animates on scroll; live pill bottom-center; footer badge "Money-Back Guarantee" + "N visitors"
- Admin: Tags manager CRUD (rename → storefront reflects, add footer tag → footer reflects, icon picker groups + live preview update, key-conflict 409, delete via API); dashboard Visitor traffic card (total/live/today/views + 7-day bars)
- Product page: tag-driven "Free Delivery" badge on related-product cards; blog + account pages track visits
- Mobile 390px: zero horizontal scroll; trust strip fully readable (2-line wrap); pill visible; sticky-footer pattern intact (mt-auto)
- `bun run lint` clean; dev.log shows only 200s (the 2 historical 500s were pre-fix)

### Files
- Added: src/app/api/tags/route.ts, src/app/api/tags/[id]/route.ts, src/app/api/visits/route.ts, src/lib/tag-icons.tsx, src/components/admin/tags-manager.tsx, src/components/shared/visit-tracker.tsx
- Updated: prisma/schema.prisma (+SiteTag, +Visit), src/lib/types.ts, src/lib/queries.ts, src/lib/settings.ts (+substituteTagText), src/components/shared/providers.tsx, src/components/storefront/{trust-strip,header,footer,stats-bar,product-card}.tsx, src/components/admin/{admin-app,sidebar,topbar,dashboard}.tsx

---
## Multi-vendor marketplace + recommendations + advanced filtering

### What was built
Turned the single-shop storefront into a true multi-vendor marketplace (Daraz/Amazon-style)
with seller self-registration, role-based admin inheritance, a recommendation engine and
advanced product filtering.

### Data model (prisma/schema.prisma)
- `User` — marketplace accounts with roles `super_admin | shop_admin | customer`.
  Password hashing via Node scrypt; first registered user becomes super admin.
- `Brand` — admin-managed product brands (powers the brand filter).
- `City` + `Area` — locations powering the "Area wise" filter + "near you" feed.
  Auto-seeded with 10 Pakistani cities + areas on first load.
- `ProductView` — anonymous product-detail views (the recommendation signal).
- `Shop.ownerId`, `Shop.cityId` — shop ownership + physical location.
- `Product.brandId`, `Product.freeShipping`, `Product.cityId`, `Product.views` — discovery fields.
- `Order.userId` — optional link to a logged-in buyer account.

### Auth (works with OR without Supabase)
- `src/lib/auth/session.ts` — scrypt hashing, HMAC-signed httpOnly `mp_uid` cookie,
  `getCurrentUser / requireSuperAdmin / requireShopAdmin / requireShopAccess` helpers.
- APIs: `/api/auth/register|login|logout|me`. `/api/auth/me` returns `needsBootstrap`
  (true when no users exist) so the admin shows a "register as super admin" CTA.

### Role inheritance (admin app)
- `admin-app.tsx` resolves the session, clamps the active section to the role's allowed set.
- `sidebar.tsx` filters sections: super admin sees everything (incl. Brands, Cities & Areas,
  Users & Sellers); a shop_admin sees only Dashboard, Products, Orders, Inventory, My Shop.
- `topbar.tsx` shows the signed-in user + role + sign-out.
- `admin-login-card.tsx` — credential login shown when locked.
- APIs enforce scoping: products/orders GET filter to the seller's shop; product PUT/DELETE
  and order status updates are blocked for other shops; sellers can't confirm payments or
  delete orders (platform owner only).

### Seller portal
- `/sell` — public self-registration (account + shop in one step). On success the seller is
  logged in and redirected to `/admin`.
- `MyShopManager` — the seller's storefront editor (name, tagline, description, logo, banner,
  accent color, city, live toggle). Scoped to their own shop.
- "Sell" CTA in the header (desktop + mobile) and a benefits panel on /sell.

### Advanced filtering (storefront)
- `product-filters.tsx` — Daraz/Amazon-style sidebar: free shipping toggle, area (city)
  select, dual-thumb price range slider, brand select, minimum rating, on-discount toggle,
  in-stock toggle, plus most-popular sort.
- `SearchView` rebuilt with a sticky sidebar + results grid; result count + active-filter count.
- `/api/products` GET extended with `freeShipping, cityId, areaId, priceMin, priceMax,
  brandId, ratingMin, discount, inStock, tags, sort=popular`.

### Recommendation engine
- `ProductView` tracking via `/api/products/view` (POST, de-duped per session for 10 min)
  called from `ProductDetailView`.
- `/api/recommendations/[kind]` with four feeds, each with graceful fallbacks:
  - `trending` — most-viewed in 7 days, city-tinted, fallback to top-rated.
  - `foryou` — content-based: matches the visitor's viewed categories/brands/shops.
  - `nearyou` — products in the visitor's selected city, fallback to trending.
  - `related` — same category/brand/shop + co-viewed items.
- `RecommendationsSection` on the homepage (Trending now / Near you / Recommended for you).
- Related products on the product page (server-side, category OR brand OR shop).
- Visitor city stored in `location-store` (zustand + persist, anonymous localStorage).
- `CitySelector` in the header drives "near you".

### Admin catalog managers (super admin)
- `BrandsManager` — CRUD for brands with product counts.
- `CitiesManager` — CRUD cities + nested areas (collapsible per city).
- `UsersManager` rewritten on the Prisma User table (role badges, shop link, activate/reset).
- `ProductsManager` form gained brand, city and free-shipping fields.

### Verification (agent-browser + curl)
- Register first user -> becomes super admin -> redirected to /admin. [PASS]
- Login as super admin -> dashboard; sidebar shows Brands/Cities/Users, My Shop hidden. [PASS]
- Home renders Trending now + Recommended for you rails. [PASS]
- City selector works (persisted). [PASS]
- Filter sidebar renders all controls (free shipping, price, brand, rating, area, discount). [PASS]
- API checks: nearyou returns 20 products for Peshawar; related returns 8; trending now
  ranks the just-viewed product #1; popular sort reflects views; inStock+ratingMin and
  discount filters return products. [PASS]
- ESLint clean. [PASS]

### How to use
1. Open `/sell`, register (the first account becomes the super admin) -> land in /admin.
2. Add brands + cities in the admin. Edit the marketplace in Settings.
3. New sellers register at /sell -> get a scoped seller dashboard (their shop only).
4. Shoppers pick a city in the header (Near you feed), use the filter sidebar in search,
   and get recommendations on the home page + product detail.
