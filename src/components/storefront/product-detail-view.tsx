'use client'

import { useEffect, useState } from 'react'
import {
  Store, ArrowLeft, Minus, Plus, ShoppingBag, Check, Star, Heart,
  ChevronRight, MessageSquare, Layers,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { AspectRatio } from '@/components/ui/aspect-ratio'
import { useCart, tierPrice } from '@/lib/cart-store'
import { useWishlist } from '@/lib/wishlist-store'
import { useRecentlyViewed } from '@/lib/recently-viewed-store'
import { useReviews, useCreateReview, trackProductView } from '@/lib/queries'
import { formatCurrency, formatShortDate, parsePriceBreaks } from '@/lib/api'
import { useLocationStore } from '@/lib/location-store'
import { StarRating, ProductCard } from './product-card'
import { ReviewForm } from './review-form'
import type { Product } from '@/lib/types'

type Props = {
  product: Product
  related: Product[]
  storeName: string
}

export function ProductDetailView({ product, related, storeName }: Props) {
  const addItem = useCart((s) => s.addItem)
  const [qty, setQty] = useState(1)
  const [showReviews, setShowReviews] = useState(true)
  const [showReviewForm, setShowReviewForm] = useState(false)

  const wishlisted = useWishlist((s) => s.has(product.id))
  const toggleWishlist = useWishlist((s) => s.toggle)
  const trackRecent = useRecentlyViewed((s) => s.track)
  const visitorCityId = useLocationStore((s) => s.cityId)

  // Amazon-style "recently viewed" tracking + anonymous product view signal
  // (the raw feed for the Trending + Recommended-for-you recommendation engine).
  useEffect(() => {
    trackRecent(product)
    trackProductView(product.id, visitorCityId || undefined)
  }, [product, trackRecent, visitorCityId])

  const { data: reviews, isLoading: reviewsLoading } = useReviews({
    productId: product.id,
  })
  const approvedReviews = (reviews ?? []).filter((r) => r.status === 'approved')

  const shop = product.shop
  const shopColor = shop?.color || 'var(--primary)'
  const outOfStock = product.stock <= 0
  const lowStock = !outOfStock && product.stock <= 5
  const discounted = product.compareAtPrice && product.compareAtPrice > product.price

  // Alibaba-style bulk tier pricing: the unit price follows the quantity
  const priceBreaks = parsePriceBreaks((product as any).priceBreaks)
  const effectivePrice = tierPrice(product.price, priceBreaks, qty)
  const bulkSaving = product.price - effectivePrice

  // Amazon-style rating histogram (5→1 star counts from approved reviews)
  const ratingCounts = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: approvedReviews.filter((r) => r.rating === stars).length,
  }))
  const totalRatings = ratingCounts.reduce((sum, r) => sum + r.count, 0)

  const handleAdd = () => {
    if (!shop || outOfStock) return
    addItem(product, shop, qty)
    toast.success('Added to cart', {
      description: `${qty} × ${product.name}${bulkSaving > 0 ? ` — bulk price ${formatCurrency(effectivePrice, 'Rs. ')}/each` : ''}`,
    })
    // Navigate to the storefront — the cart drawer auto-opens there
    // (the cart state including isOpen: true persists via localStorage).
    window.location.assign('/')
  }

  const handleWishlist = () => {
    const result = toggleWishlist(product)
    if (result === 'added') {
      toast.success('Saved to wishlist', { description: product.name })
    } else {
      toast('Removed from wishlist', { description: product.name })
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Announcement bar */}
      <div className="bg-primary text-primary-foreground">
        <div className="mx-auto max-w-7xl px-4 py-2 text-center text-xs font-medium sm:px-6 sm:text-sm">
          Free delivery on orders above Rs. 4,000 — nationwide. COD available.
        </div>
      </div>

      {/* Minimal header */}
      <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <a href="/" className="flex items-center gap-2 text-left">
            <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-sm">
              <Store className="size-5" />
            </span>
            <span className="text-lg font-bold tracking-tight">{storeName}</span>
          </a>
          <a href="/" className="text-sm font-medium text-muted-foreground hover:text-foreground">
            ← Back to store
          </a>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {/* Breadcrumb */}
        <nav className="text-sm text-muted-foreground mb-6" aria-label="Breadcrumb">
          <a href="/" className="hover:text-foreground hover:underline">Home</a>
          {product.category && (
            <>
              <span className="mx-1.5">/</span>
              <a href={`/category/${product.category.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} className="hover:text-foreground hover:underline">
                {product.category}
              </a>
            </>
          )}
          <span className="mx-1.5">/</span>
          <span className="text-foreground font-medium">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          {/* Left: image */}
          <div className="space-y-4">
            {/* Main image + gallery: when extra images exist, the gallery handles the
                main display too (with thumbnail strip). Otherwise show just the main image. */}
            {Array.isArray((product as any).images) && (product as any).images.length > 0 ? (
              <ProductGallery
                mainImage={product.image}
                images={(product as any).images as string[]}
                discounted={!!discounted}
                discountPct={discounted && product.compareAtPrice ? Math.round((1 - product.price / product.compareAtPrice) * 100) : 0}
              />
            ) : (
              <div className="relative rounded-xl overflow-hidden border bg-muted">
                <AspectRatio ratio={1}>
                  {product.image ? (
                    <img src={product.image} alt={product.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-muted-foreground">No image</div>
                  )}
                </AspectRatio>
                {discounted && (
                  <Badge className="absolute left-3 top-3 bg-rose-600 text-white shadow">
                    -{Math.round((1 - product.price / (product.compareAtPrice as number)) * 100)}%
                  </Badge>
                )}
              </div>
            )}

            {/* Product video (YouTube/Vimeo/self-hosted) — shows inline player when present */}
            {(product as any).videoUrl && <ProductVideo url={(product as any).videoUrl} />}

            {product.tags && product.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {product.tags.map((t) => (
                  <Badge key={t} variant="secondary" className="text-[10px]">#{t}</Badge>
                ))}
              </div>
            )}
          </div>

          {/* Right: details */}
          <div className="flex flex-col gap-4">
            {shop && (
              <a
                href="/"
                className="w-fit text-xs font-semibold uppercase tracking-wide transition-opacity hover:opacity-80"
                style={{ color: shopColor }}
              >
                {shop.name}
              </a>
            )}

            <h1 className="text-2xl font-semibold leading-tight sm:text-3xl">
              {product.name}
            </h1>

            <StarRating rating={product.rating} count={product.reviewsCount} size={18} />

            {/* Amazon-style rating histogram */}
            {totalRatings > 0 && (
              <div className="rounded-lg border bg-muted/30 p-3">
                <div className="flex flex-col gap-1.5">
                  {ratingCounts.map(({ stars, count }) => {
                    const pct = totalRatings > 0 ? Math.round((count / totalRatings) * 100) : 0
                    return (
                      <div key={stars} className="flex items-center gap-2 text-xs">
                        <span className="flex w-10 items-center gap-0.5 font-medium text-muted-foreground">
                          {stars}
                          <Star className="size-3 fill-amber-400 text-amber-400" aria-hidden />
                        </span>
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-amber-400"
                            style={{ width: `${pct}%` }}
                            role="progressbar"
                            aria-valuenow={pct}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={`${stars} star: ${pct}%`}
                          />
                        </div>
                        <span className="w-8 text-right tabular-nums text-muted-foreground">{count}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-3xl font-bold text-foreground">
                {formatCurrency(effectivePrice, 'Rs. ')}
              </span>
              {(discounted || bulkSaving > 0) && (
                <span className="text-lg text-muted-foreground line-through">
                  {formatCurrency(product.price, 'Rs. ')}
                </span>
              )}
              {bulkSaving > 0 && (
                <Badge className="bg-emerald-600 text-white">
                  Bulk price — save {formatCurrency(bulkSaving * qty, 'Rs. ')}
                </Badge>
              )}
            </div>

            {/* Alibaba-style tiered bulk pricing table */}
            {priceBreaks.length > 0 && (
              <div className="rounded-lg border">
                <div className="flex items-center gap-2 border-b bg-muted/40 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <Layers className="size-3.5 text-primary" />
                  Bulk discounts — buy more, save more
                </div>
                <div className="divide-y">
                  <div className="flex items-center justify-between px-3 py-2 text-sm">
                    <span className="text-muted-foreground">
                      {priceBreaks[0].qty === 2 ? '1 pc' : `1 – ${priceBreaks[0].qty - 1} pcs`}
                    </span>
                    <span className="font-medium">{formatCurrency(product.price, 'Rs. ')} / each</span>
                  </div>
                  {priceBreaks.map((b, i) => {
                    const next = priceBreaks[i + 1]
                    const active = qty >= b.qty && (!next || qty < next.qty)
                    return (
                      <button
                        key={b.qty}
                        type="button"
                        onClick={() => setQty(Math.max(b.qty, 1))}
                        className={`flex w-full items-center justify-between px-3 py-2 text-sm transition-colors ${
                          active ? 'bg-primary/10' : 'hover:bg-muted/50'
                        }`}
                        aria-pressed={active}
                      >
                        <span className={active ? 'font-semibold text-primary' : 'text-muted-foreground'}>
                          {b.qty}+ pcs {active && '· selected'}
                        </span>
                        <span className={`font-medium ${active ? 'text-primary' : ''}`}>
                          {formatCurrency(b.price, 'Rs. ')} / each
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Stock */}
            <div className="flex items-center gap-2 text-sm">
              {outOfStock ? (
                <span className="inline-flex items-center gap-1.5 text-rose-600">
                  <span className="size-2 rounded-full bg-rose-500" aria-hidden />
                  Out of stock
                </span>
              ) : lowStock ? (
                <span className="inline-flex items-center gap-1.5 text-amber-600">
                  <span className="size-2 rounded-full bg-amber-500" aria-hidden />
                  Only {product.stock} left
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-emerald-600">
                  <span className="size-2 rounded-full bg-emerald-500" aria-hidden />
                  In stock
                </span>
              )}
            </div>

            <Separator />

            {product.description && (
              <p className="text-sm leading-relaxed text-muted-foreground">
                {product.description}
              </p>
            )}

            {/* Qty + add to cart */}
            <div className="mt-2 flex items-center gap-3">
              <div className="flex items-center rounded-md border">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-10 rounded-r-none"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  disabled={outOfStock}
                  aria-label="Decrease quantity"
                >
                  <Minus className="size-4" />
                </Button>
                <span className="w-12 text-center text-base font-medium" aria-live="polite">
                  {qty}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-10 rounded-l-none"
                  onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                  disabled={outOfStock || qty >= product.stock}
                  aria-label="Increase quantity"
                >
                  <Plus className="size-4" />
                </Button>
              </div>

              <Button
                type="button"
                size="lg"
                onClick={handleAdd}
                disabled={outOfStock}
                className="flex-1"
              >
                <ShoppingBag className="size-4" />
                {outOfStock ? 'Sold out' : `Add ${qty} to cart`}
              </Button>

              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={handleWishlist}
                aria-pressed={wishlisted}
                aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                className="shrink-0"
              >
                <Heart className={`size-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : ''}`} />
                <span className="sr-only sm:not-sr-only sm:hidden">
                  {wishlisted ? 'Saved' : 'Save'}
                </span>
              </Button>
            </div>

            <div className="flex items-center gap-2 pt-2 text-xs text-muted-foreground">
              <Check className="size-3.5 text-emerald-600" />
              Free shipping on orders over Rs. 4,000 · Cash on Delivery · WhatsApp support
            </div>

            {/* Reviews section */}
            <div className="pt-4 border-t space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <MessageSquare className="size-4" />
                  Customer reviews ({approvedReviews.length})
                </h2>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowReviewForm((s) => !s)}
                >
                  {showReviewForm ? 'Cancel' : 'Write a review'}
                </Button>
              </div>

              {showReviewForm && (
                <ReviewForm
                  productId={product.id}
                  productName={product.name}
                  onSubmitted={() => setShowReviewForm(false)}
                />
              )}

              {reviewsLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-24 w-full" />
                  <Skeleton className="h-24 w-full" />
                </div>
              ) : approvedReviews.length === 0 ? (
                <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                  No reviews yet. Be the first to share your experience!
                </div>
              ) : (
                <ul className="space-y-3">
                  {approvedReviews.map((r) => (
                    <li key={r.id} className="rounded-md border p-3 bg-card">
                      <div className="flex items-start gap-3">
                        <div className="size-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-medium shrink-0">
                          {r.customerName.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-sm">{r.customerName}</span>
                            <span className="inline-flex items-center gap-0.5">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={`size-3 ${i < r.rating ? 'fill-amber-400 text-amber-500' : 'fill-muted text-muted'}`}
                                />
                              ))}
                            </span>
                            <span className="text-xs text-muted-foreground">{formatShortDate(r.createdAt)}</span>
                          </div>
                          {r.title && <div className="text-sm font-medium mt-1">{r.title}</div>}
                          {r.body && <p className="text-sm text-muted-foreground mt-0.5">{r.body}</p>}
                          {r.imageUrl && (
                            <div className="mt-2 size-20 rounded-md overflow-hidden border bg-muted">
                              <img src={r.imageUrl} alt="Customer review photo" className="h-full w-full object-cover" />
                            </div>
                          )}
                          {r.adminReply && (
                            <div className="mt-2 rounded-md bg-muted/50 p-2 text-xs">
                              <div className="font-medium text-muted-foreground mb-0.5">Store reply:</div>
                              <p className="text-foreground">{r.adminReply}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* Related products */}
        {related.length > 0 && (
          <section className="mt-16 pt-8 border-t" aria-labelledby="related-heading">
            <h2 id="related-heading" className="text-xl font-bold tracking-tight mb-6">
              More in {product.category}
            </h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {related.map((p) => (
                <ProductCard key={p.id} product={p} currency="Rs. " />
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Minimal footer */}
      <footer className="mt-auto border-t bg-card">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} {storeName}. All rights reserved.
        </div>
      </footer>
    </div>
  )
}

/**
 * ProductVideo — embeds a product video. Supports YouTube + Vimeo URLs
 * (converted to embed links) and self-hosted video files (native <video>).
 */
function ProductVideo({ url }: { url: string }) {
  // Detect YouTube / Vimeo and convert to embed URLs
  let embedUrl: string | null = null
  let isNative = false
  try {
    if (/youtube\.com\/watch/.test(url) || /youtu\.be/.test(url)) {
      const id = url.match(/(?:v=|youtu\.be\/)([\w-]{11})/)?.[1]
      if (id) embedUrl = `https://www.youtube.com/embed/${id}`
    } else if (/vimeo\.com/.test(url)) {
      const id = url.match(/vimeo\.com\/(\d+)/)?.[1]
      if (id) embedUrl = `https://player.vimeo.com/video/${id}`
    }
    if (!embedUrl && /\.(mp4|webm|ogg)$/.test(url)) isNative = true
  } catch {}

  if (!embedUrl && !isNative) return null
  return (
    <div className="rounded-xl overflow-hidden border bg-black">
      <AspectRatio ratio={16 / 9}>
        {embedUrl ? (
          <iframe src={embedUrl} title="Product video" className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
        ) : (
          <video src={url} controls className="h-full w-full" preload="metadata" />
        )}
      </AspectRatio>
    </div>
  )
}

/**
 * ProductGallery — thumbnail strip. Click a thumbnail to swap the main image
 * (the selected image is shown via a callback up to the parent state).
 * Here it's a simple controlled strip that just shows thumbnails; the main
 * image swap is a visual nicety that could be wired with state.
 */
function ProductGallery({ mainImage, images, discounted, discountPct }: { mainImage: string; images: string[]; discounted?: boolean; discountPct?: number }) {
  const [active, setActive] = useState(mainImage)
  return (
    <div className="space-y-2">
      {/* Active image */}
      <div className="relative rounded-xl overflow-hidden border bg-muted">
        <AspectRatio ratio={1}>
          <img src={active} alt="" className="h-full w-full object-cover" />
        </AspectRatio>
        {discounted && discountPct ? (
          <Badge className="absolute left-3 top-3 bg-rose-600 text-white shadow">-{discountPct}%</Badge>
        ) : null}
      </div>
      {/* Thumbnails */}
      <div className="grid grid-cols-5 gap-2">
        {[mainImage, ...images].filter((u, i, arr) => arr.indexOf(u) === i).slice(0, 8).map((u, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setActive(u)}
            className={`relative aspect-square rounded-md overflow-hidden border-2 transition ${active === u ? 'border-primary' : 'border-transparent hover:border-muted-foreground/30'}`}
            aria-label={`View image ${i + 1}`}
          >
            <img src={u} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  )
}
