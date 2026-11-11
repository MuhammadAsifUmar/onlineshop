'use client'

import { useState } from 'react'
import { Minus, Plus, ShoppingBag, Check, Star, MessageSquare, ChevronDown, ChevronUp } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AspectRatio } from '@/components/ui/aspect-ratio'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { useCart } from '@/lib/cart-store'
import { useReviews } from '@/lib/queries'
import { formatCurrency, formatShortDate } from '@/lib/api'
import type { Product } from '@/lib/types'
import { StarRating } from './product-card'
import { ReviewForm } from './review-form'

type Props = {
  product: Product | null
  open: boolean
  onOpenChange: (open: boolean) => void
  currency?: string
  onNavigateShop?: (slug: string) => void
}

export function ProductQuickView({
  product,
  open,
  onOpenChange,
  currency = '$',
  onNavigateShop,
}: Props) {
  if (!product) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden p-0 sm:max-w-3xl">
        <DialogHeader className="sr-only">
          <DialogTitle>{product.name}</DialogTitle>
          <DialogDescription>
            Quick view of {product.name}
            {product.shop ? ` from ${product.shop.name}` : ''}.
          </DialogDescription>
        </DialogHeader>

        <QuickViewBody
          product={product}
          currency={currency}
          onNavigateShop={onNavigateShop}
          onAdded={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  )
}

function QuickViewBody({
  product,
  currency,
  onNavigateShop,
  onAdded,
}: {
  product: Product
  currency: string
  onNavigateShop?: (slug: string) => void
  onAdded: () => void
}) {
  const addItem = useCart((s) => s.addItem)
  const [qty, setQty] = useState(1)
  const [showReviews, setShowReviews] = useState(false)
  const [showReviewForm, setShowReviewForm] = useState(false)

  // Fetch approved reviews for this product. Use productId from the product.
  // Reviews are looked up by productId, which may differ from the product's id
  // if seeded with sample IDs. We fetch by productId AND productName to be safe.
  const { data: reviews, isLoading: reviewsLoading } = useReviews({ productId: product.id })
  const approvedReviews = (reviews ?? []).filter((r) => r.status === 'approved')
  // Also fall back to matching by productName (seeded reviews use sample IDs)
  const { data: nameReviews } = useReviews(product.name ? { productId: product.name } : undefined)
  const allApproved = [...approvedReviews, ...(nameReviews ?? []).filter((r) => r.status === 'approved' && !approvedReviews.some(a => a.id === r.id))]

  const shop = product.shop
  const shopColor = shop?.color || 'var(--primary)'
  const outOfStock = product.stock <= 0
  const lowStock = !outOfStock && product.stock <= 5
  const discounted = product.compareAtPrice && product.compareAtPrice > product.price

  const handleAdd = () => {
    if (!shop || outOfStock) return
    addItem(product, shop, qty)
    toast.success('Added to cart', {
      description: `${qty} × ${product.name}`,
    })
    onAdded()
  }

  return (
    <div className="grid max-h-[88vh] grid-cols-1 overflow-hidden sm:grid-cols-2">
      {/* Image */}
      <div className="relative bg-muted">
        <AspectRatio ratio={1} className="h-full">
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
              No image
            </div>
          )}
        </AspectRatio>
        {discounted && (
          <Badge className="absolute left-3 top-3 bg-rose-600 text-white shadow">
            -{Math.round((1 - product.price / (product.compareAtPrice as number)) * 100)}%
          </Badge>
        )}
      </div>

      {/* Details + reviews (scrollable) */}
      <div className="overflow-y-auto max-h-[88vh]">
        <div className="flex flex-col gap-4 p-6 sm:p-7">
          {shop && (
            <button
              type="button"
              onClick={() => {
                onNavigateShop?.(shop.slug)
                onAdded()
              }}
              className="w-fit text-xs font-semibold uppercase tracking-wide transition-opacity hover:opacity-80"
              style={{ color: shopColor }}
            >
              {shop.name}
            </button>
          )}

          <h2 className="text-xl font-semibold leading-tight sm:text-2xl">
            {product.name}
          </h2>

          <button
            type="button"
            onClick={() => setShowReviews((s) => !s)}
            className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <StarRating rating={product.rating} count={product.reviewsCount} size={16} />
            {showReviews ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
          </button>

          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">
              {formatCurrency(product.price, currency)}
            </span>
            {discounted && (
              <span className="text-base text-muted-foreground line-through">
                {formatCurrency(product.compareAtPrice as number, currency)}
              </span>
            )}
          </div>

          {/* Stock status */}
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

          {product.tags && product.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {product.tags.map((t) => (
                <Badge key={t} variant="secondary" className="text-[10px]">
                  #{t}
                </Badge>
              ))}
            </div>
          )}

          {/* Qty selector + add */}
          <div className="mt-2 flex items-center gap-3">
            <div className="flex items-center rounded-md border">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9 rounded-r-none"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                disabled={outOfStock}
                aria-label="Decrease quantity"
              >
                <Minus className="size-4" />
              </Button>
              <span className="w-10 text-center text-sm font-medium" aria-live="polite">
                {qty}
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-9 rounded-l-none"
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
          </div>

          <div className="flex items-center gap-2 pt-2 text-xs text-muted-foreground">
            <Check className="size-3.5 text-emerald-600" />
            Free shipping on orders over the threshold · Secure checkout
          </div>

          {/* Reviews section */}
          {showReviews && (
            <div className="space-y-4 pt-2 border-t">
              <div className="flex items-center justify-between gap-2 pt-3">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                  <MessageSquare className="size-4" />
                  Customer reviews ({allApproved.length})
                </h3>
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

              {/* Approved reviews list */}
              {reviewsLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-20 w-full" />
                  <Skeleton className="h-20 w-full" />
                </div>
              ) : allApproved.length === 0 ? (
                <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                  No reviews yet. Be the first to share your experience!
                </div>
              ) : (
                <ul className="space-y-3">
                  {allApproved.map((r) => (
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
          )}
        </div>
      </div>
    </div>
  )
}
