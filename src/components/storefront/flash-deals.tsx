'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Zap, Flame, ShoppingBag, Timer } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AspectRatio } from '@/components/ui/aspect-ratio'
import { Skeleton } from '@/components/ui/skeleton'
import { useFlashSales } from '@/lib/queries'
import { useCart } from '@/lib/cart-store'
import { formatCurrency } from '@/lib/api'
import type { FlashSale, Product } from '@/lib/types'

/**
 * Flash Deals — Daraz/Amazon "lightning deals" section.
 * A bold rose-tinted strip with a live countdown timer, deal prices
 * (discountPercent off), stock urgency, and add-to-cart in one click.
 * Renders nothing when there are no active deals.
 */

function useCountdownMs(target: string): number {
  const [ms, setMs] = useState(() => Math.max(0, new Date(target).getTime() - Date.now()))
  useEffect(() => {
    const id = setInterval(() => {
      setMs(Math.max(0, new Date(target).getTime() - Date.now()))
    }, 1000)
    return () => clearInterval(id)
  }, [target])
  return ms
}

function Countdown({ endsAt }: { endsAt: string }) {
  const ms = useCountdownMs(endsAt)
  const totalSeconds = Math.floor(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return (
    <div
      className="flex items-center gap-1 font-mono text-sm font-bold tabular-nums"
      aria-label={`Deal ends in ${hours} hours ${minutes} minutes`}
    >
      <Timer className="size-4" aria-hidden />
      <span className="rounded bg-black/25 px-1.5 py-0.5 text-white">{pad(hours)}</span>
      <span aria-hidden>:</span>
      <span className="rounded bg-black/25 px-1.5 py-0.5 text-white">{pad(minutes)}</span>
      <span aria-hidden>:</span>
      <span className="rounded bg-black/25 px-1.5 py-0.5 text-white">{pad(seconds)}</span>
    </div>
  )
}

function dealPriceOf(product: Product, percent: number): number {
  return Math.round(product.price * (1 - percent / 100))
}

function DealCard({
  deal,
  currency,
  onAddToCart,
}: {
  deal: FlashSale
  currency: string
  onAddToCart: (p: Product) => void
}) {
  const product = deal.product
  if (!product) return null
  const price = dealPriceOf(product, deal.discountPercent)
  const outOfStock = product.stock <= 0
  const lowStock = !outOfStock && product.stock <= 10
  const oldPrice = product.compareAtPrice && product.compareAtPrice > price
    ? product.compareAtPrice
    : product.price

  return (
    <div className="group flex w-full flex-col overflow-hidden rounded-lg border bg-card transition-all hover:shadow-md">
      <Link
        href={`/product/${product.slug}`}
        className="relative block"
        aria-label={`View ${product.name}`}
      >
        <AspectRatio ratio={1}>
          {product.image ? (
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${outOfStock ? 'opacity-60 grayscale' : ''}`}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-muted text-xs text-muted-foreground">
              No image
            </div>
          )}
        </AspectRatio>
        <div className="absolute left-2 top-2">
          <Badge className="bg-rose-600 text-white shadow-sm">-{deal.discountPercent}%</Badge>
        </div>
      </Link>

      <div className="flex flex-1 flex-col gap-1.5 p-3">
        {product.shop && (
          <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            {product.shop.name}
          </span>
        )}
        <Link
          href={`/product/${product.slug}`}
          className="line-clamp-2 text-sm font-medium leading-snug hover:underline"
        >
          {product.name}
        </Link>

        <div className="mt-0.5 flex items-baseline gap-1.5">
          <span className="text-base font-bold text-rose-600">
            {formatCurrency(price, currency)}
          </span>
          <span className="text-xs text-muted-foreground line-through">
            {formatCurrency(oldPrice, currency)}
          </span>
        </div>

        {lowStock && (
          <span className="text-[11px] font-medium text-amber-600">
            Only {product.stock} left — order soon!
          </span>
        )}

        <Button
          type="button"
          size="sm"
          className="mt-auto w-full bg-rose-600 text-white hover:bg-rose-700"
          disabled={outOfStock}
          onClick={() => onAddToCart(product)}
        >
          <ShoppingBag className="size-4" />
          {outOfStock ? 'Sold out' : 'Add to cart'}
        </Button>
      </div>
    </div>
  )
}

export function FlashDeals({
  currency,
  onAddToCart,
}: {
  currency: string
  onAddToCart: (p: Product) => void
}) {
  const { data: deals, isLoading } = useFlashSales()
  const addItem = useCart((s) => s.addItem)
  const visible = (deals ?? []).filter((d) => d.product)

  const handleAdd = (product: Product) => {
    if (!product.shop) {
      toast.error('Cannot add to cart', { description: 'This product is missing shop information.' })
      return
    }
    if (product.stock <= 0) {
      toast.error('Out of stock', { description: product.name })
      return
    }
    addItem(product, product.shop, 1)
    toast.success('Deal added to cart', { description: product.name })
  }

  if (isLoading) {
    return (
      <section aria-label="Flash deals" className="-mx-4 sm:mx-0">
        <div className="rounded-xl bg-gradient-to-r from-rose-600 to-rose-500 p-4">
          <Skeleton className="h-6 w-40 bg-white/20" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="aspect-[3/4] w-full rounded-lg" />
          ))}
        </div>
      </section>
    )
  }

  if (visible.length === 0) return null

  // The strip countdown ends when the earliest deal expires (most urgent).
  const endsAt = visible.reduce(
    (earliest, d) => (new Date(d.endsAt) < new Date(earliest) ? d.endsAt : earliest),
    visible[0].endsAt
  )

  return (
    <section aria-label="Flash deals" className="-mx-4 sm:mx-0">
      {/* Header strip */}
      <div className="relative overflow-hidden rounded-t-xl bg-gradient-to-r from-rose-600 via-rose-500 to-orange-500 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-white">
            <Zap className="size-5 fill-white" aria-hidden />
            <h2 className="text-lg font-bold tracking-tight sm:text-xl">
              {visible[0].title || 'Flash Deals'}
            </h2>
            <Flame className="size-4 fill-orange-200 text-orange-300" aria-hidden />
          </div>
          <div className="text-white">
            <span className="mr-2 hidden text-xs font-medium uppercase tracking-wide sm:inline">
              Ends in
            </span>
            <Countdown endsAt={endsAt} />
          </div>
        </div>
      </div>

      {/* Deal cards */}
      <div className="grid grid-cols-2 gap-3 rounded-b-xl border border-t-0 bg-card/40 p-3 sm:grid-cols-3 sm:p-4 lg:grid-cols-6">
        {visible.map((deal) => (
          <DealCard key={deal.id} deal={deal} currency={currency} onAddToCart={handleAdd} />
        ))}
      </div>
    </section>
  )
}
