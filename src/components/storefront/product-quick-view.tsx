'use client'

import { useState } from 'react'
import { Minus, Plus, ShoppingBag, Check } from 'lucide-react'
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
import { ScrollArea } from '@/components/ui/scroll-area'
import { useCart } from '@/lib/cart-store'
import { formatCurrency } from '@/lib/api'
import type { Product } from '@/lib/types'
import { StarRating } from './product-card'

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
  // Fresh state each time the dialog opens (DialogContent remounts children on open).
  const [qty, setQty] = useState(1)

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

      {/* Details */}
      <ScrollArea className="max-h-[88vh]">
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

          <StarRating rating={product.rating} count={product.reviewsCount} size={16} />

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
        </div>
      </ScrollArea>
    </div>
  )
}
