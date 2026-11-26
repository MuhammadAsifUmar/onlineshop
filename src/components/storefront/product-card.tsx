'use client'

import { Star, ShoppingBag, Eye, Heart, Truck, Layers } from 'lucide-react'
import { toast } from 'sonner'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AspectRatio } from '@/components/ui/aspect-ratio'
import { formatCurrency, parsePriceBreaks } from '@/lib/api'
import { useSettings, useSiteTags } from '@/lib/queries'
import { useWishlist } from '@/lib/wishlist-store'
import type { Product } from '@/lib/types'

/** Star rating row: shows 5 stars with fractional fill via rating value. */
export function StarRating({
  rating,
  count,
  size = 14,
  className = '',
}: {
  rating: number
  count?: number
  size?: number
  className?: string
}) {
  const rounded = Math.round(rating * 2) / 2 // nearest 0.5
  return (
    <div className={`flex items-center gap-1 ${className}`} aria-label={`Rated ${rating} out of 5${count ? ` from ${count} reviews` : ''}`}>
      <div className="flex items-center" aria-hidden>
        {[1, 2, 3, 4, 5].map((i) => {
          const fill = Math.max(0, Math.min(1, rounded - (i - 1)))
          return (
            <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
              <Star size={size} className="absolute inset-0 text-amber-400" strokeWidth={1.5} />
              <span
                className="absolute inset-0 overflow-hidden"
                style={{ width: `${fill * 100}%` }}
              >
                <Star size={size} className="text-amber-500 fill-amber-500" strokeWidth={0} />
              </span>
            </span>
          )
        })}
      </div>
      {typeof count === 'number' && (
        <span className="text-xs text-muted-foreground">({count})</span>
      )}
    </div>
  )
}

type Props = {
  product: Product
  currency?: string
  onQuickView?: (product: Product) => void
  onAddToCart?: (product: Product) => void
  onNavigateShop?: (slug: string) => void
}

export function ProductCard({
  product,
  currency = '$',
  onQuickView,
  onAddToCart,
  onNavigateShop,
}: Props) {
  const shop = product.shop
  const shopColor = shop?.color || 'var(--primary)'
  const outOfStock = product.stock <= 0
  const discounted = product.compareAtPrice && product.compareAtPrice > product.price

  const wishlisted = useWishlist((s) => s.has(product.id))
  const toggleWishlist = useWishlist((s) => s.toggle)

  // Free-shipping threshold + badge label both come from admin (courier
  // settings + the Tags & Badges manager — tag with key "free-shipping").
  const { data: settings } = useSettings()
  const { data: siteTags } = useSiteTags(true)
  const freeThreshold = parseFloat(settings?.shippingFreeThreshold ?? '0') || 0
  const freeShipping = freeThreshold > 0 && product.price >= freeThreshold
  const freeShippingLabel =
    siteTags?.find((t) => t.key === 'free-shipping' && t.isActive)?.label || 'Free shipping'

  // Best bulk tier (Alibaba-style) — surfaced as a "from" hint.
  // parsePriceBreaks tolerates raw JSON strings (server-rendered pages) and arrays.
  const breaks = parsePriceBreaks((product as any).priceBreaks)
  const bestTier = breaks.reduce<number | null>(
    (best, b) => (best === null || b.price < best ? b.price : best),
    null
  )

  const handleAdd = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (outOfStock) return
    onAddToCart?.(product)
  }

  const handleQuickView = (e: React.MouseEvent) => {
    e.stopPropagation()
    onQuickView?.(product)
  }

  const handleShopClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (shop) onNavigateShop?.(shop.slug)
  }

  const handleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation()
    const result = toggleWishlist(product)
    if (result === 'added') {
      toast.success('Saved to wishlist', { description: product.name })
    } else {
      toast('Removed from wishlist', { description: product.name })
    }
  }

  return (
    <Card
      role="article"
      tabIndex={0}
      onClick={() => onQuickView?.(product)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onQuickView?.(product)
        }
      }}
      className="group relative cursor-pointer overflow-hidden py-0 transition-all hover:shadow-md hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      aria-label={`${product.name}${shop ? ` from ${shop.name}` : ''}`}
    >
      <div className="relative">
        <AspectRatio ratio={1}>
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${outOfStock ? 'opacity-60 grayscale' : ''}`}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-muted text-muted-foreground text-xs">
              No image
            </div>
          )}
        </AspectRatio>

        {/* Discount / Featured / Sold-out / Free shipping badges */}
        <div className="absolute left-2 top-2 flex flex-col gap-1">
          {discounted && (
            <Badge className="bg-rose-600 text-white shadow-sm">
              -{Math.round((1 - product.price / (product.compareAtPrice as number)) * 100)}%
            </Badge>
          )}
          {product.featured && (
            <Badge variant="secondary" className="bg-white/90 text-foreground shadow-sm">
              Featured
            </Badge>
          )}
          {freeShipping && (
            <Badge
              className="shadow-sm"
              style={{
                backgroundColor: siteTags?.find((t) => t.key === 'free-shipping')?.color || '#16a34a',
                color: 'white',
              }}
            >
              <Truck className="size-3" />
              {freeShippingLabel}
            </Badge>
          )}
          {outOfStock && (
            <Badge variant="secondary" className="bg-zinc-900/80 text-white shadow-sm">
              Sold out
            </Badge>
          )}
        </div>

        {/* Wishlist heart (Amazon/AliExpress-style) — z-10 keeps it clickable above the quick-view overlay */}
        <button
          type="button"
          onClick={handleWishlist}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          aria-pressed={wishlisted}
          className="absolute right-2 top-2 z-10 flex size-8 items-center justify-center rounded-full bg-white/90 text-rose-500 shadow-sm backdrop-blur transition-all hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Heart className={`size-4 ${wishlisted ? 'fill-rose-500' : ''}`} />
        </button>

        {/* Quick view overlay */}
        <div className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all duration-300 group-hover:bg-black/20 group-hover:opacity-100">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={handleQuickView}
            className="bg-white text-foreground shadow-md hover:bg-white/90"
          >
            <Eye className="size-4" />
            Quick view
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2 p-3 sm:p-4">
        {shop && (
          <button
            type="button"
            onClick={handleShopClick}
            className="w-fit text-[11px] font-medium uppercase tracking-wide transition-opacity hover:opacity-80"
            style={{ color: shopColor }}
          >
            {shop.name}
          </button>
        )}
        <h3 className="line-clamp-2 text-sm font-medium leading-snug text-foreground sm:text-base">
          <a
            href={`/product/${product.slug}`}
            onClick={(e) => e.stopPropagation()}
            className="transition-colors hover:underline hover:underline-offset-2"
          >
            {product.name}
          </a>
        </h3>

        <StarRating rating={product.rating} count={product.reviewsCount} />

        <div className="mt-1 flex flex-col gap-0.5">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-semibold text-foreground sm:text-lg">
              {formatCurrency(product.price, currency)}
            </span>
            {discounted && (
              <span className="text-xs text-muted-foreground line-through sm:text-sm">
                {formatCurrency(product.compareAtPrice as number, currency)}
              </span>
            )}
          </div>
          {bestTier !== null && bestTier < product.price && (
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <Layers className="size-3 text-primary" />
              Bulk from {formatCurrency(bestTier, currency)}
            </span>
          )}
        </div>

        <Button
          type="button"
          size="sm"
          onClick={handleAdd}
          disabled={outOfStock}
          className="mt-1 w-full"
        >
          <ShoppingBag className="size-4" />
          {outOfStock ? 'Sold out' : 'Add to cart'}
        </Button>
      </div>
    </Card>
  )
}

export function ProductCardSkeleton() {
  return (
    <Card className="overflow-hidden py-0">
      <AspectRatio ratio={1}>
        <div className="h-full w-full bg-accent animate-pulse" />
      </AspectRatio>
      <div className="flex flex-col gap-2 p-3 sm:p-4">
        <div className="h-3 w-16 rounded bg-accent animate-pulse" />
        <div className="h-4 w-3/4 rounded bg-accent animate-pulse" />
        <div className="h-3 w-20 rounded bg-accent animate-pulse" />
        <div className="h-5 w-20 rounded bg-accent animate-pulse" />
        <div className="h-8 w-full rounded bg-accent animate-pulse" />
      </div>
    </Card>
  )
}
