'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, X, Package, Sparkles, Store as StoreIcon, ArrowRight } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useShops, useHeroSlides, useSettings, useProducts } from '@/lib/queries'
import { useCart } from '@/lib/cart-store'
import { useT } from '@/lib/i18n'
import type { Product, Shop, HeroSlide, SettingsMap } from '@/lib/types'
import { Header } from './header'
import { Footer } from './footer'
import { HeroCarousel, HeroCarouselSkeleton } from './hero-carousel'
import { ShopsGrid } from './shops-grid'
import { ProductsSection } from './products-section'
import { ShopDetail } from './shop-detail'
import { ProductQuickView } from './product-quick-view'
import { CartDrawer } from './cart-drawer'
import { CheckoutModal } from './checkout-modal'
import { FloatingWhatsApp } from './floating-whatsapp'
import { FlashDeals } from './flash-deals'
import { WishlistDrawer } from './wishlist-drawer'
import { RecentlyViewed } from './recently-viewed'
import { TrustStrip } from './trust-strip'
import { StatsBar } from './stats-bar'
import { CategoryTiles } from './category-tiles'
import { Testimonials } from './testimonials'
import { Newsletter } from './newsletter'
import { RecommendationsSection } from './recommendations-section'
import { ValuePropsSection } from './value-props-section'
import { ProductFiltersSidebar, EMPTY_FILTERS, countActiveFilters, type FilterState } from './product-filters'
import { Reveal } from '@/components/shared/reveal'

const SORT_OPTIONS: { value: string; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'popular', label: 'Most Popular' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'name', label: 'Alphabetical' },
]

function useDebounced<T>(value: T, delay = 250): T {
  const [d, setD] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setD(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return d
}

export function StorefrontApp({
  initialShop,
  initialSearch,
}: {
  initialShop?: string
  initialSearch?: string
}) {
  const [currentShopSlug, setCurrentShopSlug] = useState<string | null>(initialShop ?? null)
  const [searchQuery, setSearchQuery] = useState<string>(initialSearch ?? '')
  const [searchSort, setSearchSort] = useState<string>('newest')
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null)
  const [checkoutOpen, setCheckoutOpen] = useState(false)

  const cartOpen = useCart((s) => s.isOpen)
  const setCartOpen = useCart((s) => s.setOpen)
  const addItem = useCart((s) => s.addItem)
  const itemCount = useCart((s) => s.items.reduce((n, i) => n + i.qty, 0))

  const { data: settings } = useSettings()
  const { data: shops, isLoading: shopsLoading } = useShops()
  const { data: heroSlides } = useHeroSlides()

  const currency = settings?.currency || '$'

  const debouncedSearch = useDebounced(searchQuery.trim(), 250)
  const view: 'home' | 'shop' | 'search' = debouncedSearch
    ? 'search'
    : currentShopSlug
    ? 'shop'
    : 'home'

  const navigateShop = (slug: string | null) => {
    setSearchQuery('')
    setCurrentShopSlug(slug)
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const handleSearchChange = (value: string) => {
    setSearchQuery(value)
    // Searching switches to the search view (regardless of current shop).
    // Keep currentShopSlug so clearing search returns to the shop if there was one.
    if (value && currentShopSlug) {
      // do nothing — view derived from debouncedSearch takes priority
    }
  }

  const handleAddToCart = (product: Product) => {
    if (!product.shop) {
      toast.error('Cannot add to cart', {
        description: 'This product is missing shop information.',
      })
      return
    }
    if (product.stock <= 0) {
      toast.error('Out of stock', { description: product.name })
      return
    }
    addItem(product, product.shop, 1)
    toast.success('Added to cart', { description: product.name })
  }

  const handleHeroCta = (link: string) => {
    if (!link) return
    const match = (shops ?? []).find((s) => s.slug === link)
    if (match) {
      navigateShop(match.slug)
      return
    }
    if (
      link.startsWith('http') ||
      link.startsWith('/') ||
      link.startsWith('?')
    ) {
      window.location.href = link
    }
  }

  const handleQuickViewOpenChange = (open: boolean) => {
    if (!open) setQuickViewProduct(null)
  }

  const animationKey = `${view}:${currentShopSlug ?? ''}`

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Header
        settings={settings}
        shops={shops}
        shopsLoading={shopsLoading}
        searchValue={searchQuery}
        onSearchChange={handleSearchChange}
        onNavigateShop={navigateShop}
        onCartClick={() => setCartOpen(true)}
        itemCount={itemCount}
        currentShopSlug={currentShopSlug}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={animationKey}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            {view === 'search' ? (
              <SearchView
                query={debouncedSearch}
                rawQuery={searchQuery}
                sort={searchSort}
                onSortChange={setSearchSort}
                currency={currency}
                onClear={() => setSearchQuery('')}
                onQuickView={setQuickViewProduct}
                onAddToCart={handleAddToCart}
                onNavigateShop={navigateShop}
              />
            ) : view === 'shop' && currentShopSlug ? (
              <ShopDetail
                slug={currentShopSlug}
                currency={currency}
                onNavigateShop={navigateShop}
                onQuickView={setQuickViewProduct}
                onAddToCart={handleAddToCart}
              />
            ) : (
              <HomeView
                heroSlides={heroSlides ?? []}
                heroLoading={!heroSlides}
                shops={shops}
                shopsLoading={shopsLoading}
                currency={currency}
                onHeroCta={handleHeroCta}
                onQuickView={setQuickViewProduct}
                onAddToCart={handleAddToCart}
                onNavigateShop={navigateShop}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Wishlist drawer + floating WhatsApp live outside the animated view switcher */}

      <Footer settings={settings} shops={shops} onNavigateShop={navigateShop} />

      <CartDrawer
        open={cartOpen}
        onOpenChange={setCartOpen}
        currency={currency}
        settings={settings}
        onCheckout={() => setCheckoutOpen(true)}
      />
      <ProductQuickView
        product={quickViewProduct}
        open={!!quickViewProduct}
        onOpenChange={handleQuickViewOpenChange}
        currency={currency}
        onNavigateShop={navigateShop}
      />
      <CheckoutModal
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        currency={currency}
        settings={settings}
      />
      <WishlistDrawer currency={currency} />
      <FloatingWhatsApp />
    </div>
  )
}

/* ---------------- Home view ---------------- */

function HomeView({
  heroSlides,
  heroLoading,
  shops,
  shopsLoading,
  currency,
  onHeroCta,
  onQuickView,
  onAddToCart,
  onNavigateShop,
}: {
  heroSlides: HeroSlide[]
  heroLoading: boolean
  shops: Shop[] | undefined
  shopsLoading: boolean
  currency: string
  onHeroCta: (link: string) => void
  onQuickView: (p: Product) => void
  onAddToCart: (p: Product) => void
  onNavigateShop: (slug: string | null) => void
}) {
  const { t } = useT()
  const featuredHeader = (
    <Badge variant="secondary" className="gap-1">
      <Sparkles className="size-3.5 text-primary" />
      {t('home.handpicked')}
    </Badge>
  )

  return (
    <div className="flex flex-col gap-10 sm:gap-12">
      {/* Hero */}
      <section aria-label="Featured promotions" className="-mx-4 sm:mx-0 sm:rounded-xl sm:overflow-hidden">
        {heroLoading ? (
          <HeroCarouselSkeleton />
        ) : heroSlides.length > 0 ? (
          <HeroCarousel slides={heroSlides} onCtaClick={onHeroCta} />
        ) : (
          <FallbackHero />
        )}
      </section>

      {/* Service promises (Daraz-style trust strip) — values from admin settings */}
      <TrustStrip />

      {/* Flash deals (Daraz/Amazon-style lightning deals with countdown) */}
      <FlashDeals currency={currency} onAddToCart={onAddToCart} />

      {/* Recommendation engine: Trending now, Near you, Recommended for you */}
      <RecommendationsSection
        currency={currency}
        onQuickView={onQuickView}
        onAddToCart={onAddToCart}
        onNavigateShop={(slug) => onNavigateShop(slug)}
      />

      {/* Shop by category */}
      <CategoryTiles />

      {/* Live marketplace stats (animated counters from real data) */}
      <StatsBar />

      {/* Why shop with us — value proposition for first-time visitors */}
      <ValuePropsSection />

      {/* Shops */}
      <section aria-labelledby="shops-heading">
        <Reveal>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
            <div>
              <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
                <StoreIcon className="size-3.5" />
                {t('home.shopsEyebrow')}
              </div>
              <h2 id="shops-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">
                {t('home.shopsTitle')}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t('home.shopsSubtitle')}
              </p>
            </div>
          </div>
        </Reveal>
        <ShopsGrid
          shops={shops ?? []}
          loading={shopsLoading}
          onNavigateShop={(slug) => onNavigateShop(slug)}
        />
      </section>

      {/* Featured products */}
      <section aria-labelledby="featured-heading">
        <Reveal>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
            <div>
              <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
                <Sparkles className="size-3.5" />
                Featured
              </div>
              <h2 id="featured-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">
                Featured products
              </h2>
            </div>
            {featuredHeader}
          </div>
        </Reveal>
        <ProductsSection
          params={{ featured: true, limit: 8, sort: 'rating' }}
          currency={currency}
          cols={4}
          emptyMessage="No featured products yet."
          onQuickView={onQuickView}
          onAddToCart={onAddToCart}
          onNavigateShop={(slug) => onNavigateShop(slug)}
        />
      </section>

      {/* All products */}
      <section aria-labelledby="all-heading">
        <Reveal>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
            <div>
              <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
                <Package className="size-3.5" />
                Everything
              </div>
              <h2 id="all-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">
                All products
              </h2>
            </div>
            {(shops ?? []).filter((s) => s.isActive).length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onNavigateShop((shops ?? [])[0]?.slug ?? null)}
              >
                Browse by shop
                <ArrowRight className="size-4" />
              </Button>
            )}
          </div>
        </Reveal>
        <ProductsSection
          params={{ limit: 12, sort: 'newest' }}
          currency={currency}
          cols={4}
          emptyMessage="No products yet — check back soon."
          onQuickView={onQuickView}
          onAddToCart={onAddToCart}
          onNavigateShop={(slug) => onNavigateShop(slug)}
        />
      </section>

      {/* Recently viewed (Amazon/AliExpress-style) */}
      <RecentlyViewed currency={currency} />

      {/* Customer testimonials — real approved reviews */}
      <Testimonials />

      {/* Newsletter signup — emails land in the Subscriber table */}
      <Newsletter />
    </div>
  )
}

function FallbackHero() {
  return (
    <div className="relative flex min-h-[280px] flex-col justify-center gap-3 bg-gradient-to-br from-primary to-amber-700 px-6 py-12 text-white sm:min-h-[360px] sm:px-12 md:min-h-[440px]">
      <div className="max-w-2xl">
        <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/80">
          <StoreIcon className="size-3.5" />
          Welcome
        </div>
        <h2 className="text-3xl font-bold leading-tight sm:text-4xl md:text-5xl">
          Authentic KPK, delivered nationwide.
        </h2>
        <p className="mt-3 text-base text-white/90 sm:text-lg">
          Pure Charsadda honey, Bilona desi ghee, handcrafted Peshawari chappals, premium dry fruits, and natural herbal remedies — sourced directly from local farmers and artisans.
        </p>
      </div>
    </div>
  )
}

/* ---------------- Search view ---------------- */

function SearchView({
  query,
  rawQuery,
  sort,
  onSortChange,
  currency,
  onClear,
  onQuickView,
  onAddToCart,
  onNavigateShop,
}: {
  query: string
  rawQuery: string
  sort: string
  onSortChange: (s: string) => void
  currency: string
  onClear: () => void
  onQuickView: (p: Product) => void
  onAddToCart: (p: Product) => void
  onNavigateShop: (slug: string | null) => void
}) {
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS)
  const activeCount = countActiveFilters(filters)

  // Build the query params from the search term + sort + all advanced filters.
  const params: Record<string, any> = { search: query, sort, limit: 60 }
  if (filters.freeShipping) params.freeShipping = 'true'
  if (filters.cityId) params.cityId = filters.cityId
  if (filters.priceMin > 0) params.priceMin = filters.priceMin
  if (filters.priceMax > 0) params.priceMax = filters.priceMax
  if (filters.brandId) params.brandId = filters.brandId
  if (filters.ratingMin > 0) params.ratingMin = filters.ratingMin
  if (filters.discount) params.discount = 'true'
  if (filters.inStock) params.inStock = 'true'
  if (filters.tags.length) params.tags = filters.tags.join(',')

  const { data, isLoading } = useProducts(params)
  const count = data?.length ?? 0

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
            <Search className="size-3.5" />
            {query ? 'Search results' : 'Browse all products'}
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {query ? <>&ldquo;{rawQuery || query}&rdquo;</> : 'All products'}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isLoading
              ? 'Searching…'
              : `${count} product${count === 1 ? '' : 's'} found${
                  activeCount > 0 ? ` · ${activeCount} filter${activeCount === 1 ? '' : 's'} applied` : ''
                }${query !== rawQuery ? ' (still typing…)' : ''}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {query && (
            <Button type="button" variant="ghost" size="sm" onClick={onClear}>
              <X className="size-4" />
              Clear search
            </Button>
          )}
          <label htmlFor="search-sort" className="text-xs text-muted-foreground">
            Sort
          </label>
          <Select value={sort} onValueChange={onSortChange}>
            <SelectTrigger id="search-sort" size="sm" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        {/* Filter sidebar — sticky on desktop, inline on mobile */}
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <div className="rounded-xl border bg-card p-4 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
            <ProductFiltersSidebar value={filters} onChange={setFilters} maxPrice={20000} />
          </div>
        </aside>

        <div>
          <ProductsSection
            params={params}
            currency={currency}
            cols={3}
            emptyMessage={
              query
                ? `No products match "${query}". Try a different keyword or loosen your filters.`
                : 'No products match these filters. Try widening the price range or clearing a filter.'
            }
            onQuickView={onQuickView}
            onAddToCart={onAddToCart}
            onNavigateShop={(slug) => onNavigateShop(slug)}
          />
        </div>
      </div>
    </div>
  )
}
