'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeft, Package, Store } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useShop, useCategories } from '@/lib/queries'
import type { Product } from '@/lib/types'
import { ProductsSection } from './products-section'

type Props = {
  slug: string
  currency?: string
  onNavigateShop?: (slug: string | null) => void
  onQuickView?: (product: Product) => void
  onAddToCart?: (product: Product) => void
}

const SORT_OPTIONS: { value: string; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
  { value: 'name', label: 'Alphabetical' },
]

export function ShopDetail({
  slug,
  currency = '$',
  onNavigateShop,
  onQuickView,
  onAddToCart,
}: Props) {
  const { data: shop, isLoading: shopLoading } = useShop(slug)
  const [category, setCategory] = useState<string>('all')
  const [sort, setSort] = useState<string>('newest')

  // Categories for this shop (only available once we have shopId)
  const { data: categories = [] } = useCategories(shop?.id)

  const color = shop?.color || 'var(--primary)'

  const productsParams: Record<string, any> = {
    shop: slug,
    sort,
    limit: 60,
  }
  if (category !== 'all') productsParams.category = category

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="flex flex-col gap-6 sm:gap-8"
    >
      {/* Back link */}
      <button
        type="button"
        onClick={() => onNavigateShop?.(null)}
        className="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        All shops
      </button>

      {/* Banner */}
      {shopLoading ? (
        <Skeleton className="h-44 w-full rounded-xl sm:h-56" />
      ) : (
        shop && (
          <div
            className="relative w-full overflow-hidden rounded-xl"
            style={{ backgroundColor: color }}
          >
            {shop.banner && (
              <img
                src={shop.banner}
                alt={shop.name}
                className="absolute inset-0 h-full w-full object-cover"
                loading="eager"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/10" aria-hidden />
            <div className="relative z-10 flex min-h-[176px] flex-col justify-end gap-2 p-6 text-white sm:min-h-[224px] sm:p-8">
              <div className="flex items-center gap-2">
                <Store className="size-5" />
                <span className="text-xs font-medium uppercase tracking-widest opacity-90">
                  Shop
                </span>
              </div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{shop.name}</h1>
              {shop.tagline && (
                <p className="text-base text-white/85 sm:text-lg">{shop.tagline}</p>
              )}
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <Badge variant="secondary" className="bg-white/90 text-foreground">
                  {shop.productCount ?? 0} items
                </Badge>
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: color, boxShadow: `0 0 0 3px ${color}55` }}
                  aria-hidden
                />
              </div>
            </div>
          </div>
        )
      )}

      {/* Description */}
      {shop?.description && (
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          {shop.description}
        </p>
      )}

      {/* Filters + sort bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-2 overflow-x-auto pb-1">
          <CategoryChip
            active={category === 'all'}
            onClick={() => setCategory('all')}
            label="All"
            color={color}
          />
          {categories.map((c) => (
            <CategoryChip
              key={c.id}
              active={category === c.slug}
              onClick={() => setCategory(c.slug)}
              label={c.name}
              color={color}
            />
          ))}
          {categories.length === 0 && (
            <span className="text-xs text-muted-foreground">No categories defined.</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="shop-sort" className="text-xs text-muted-foreground">
            Sort
          </label>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger id="shop-sort" size="sm" className="w-44">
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

      {/* Products */}
      <ProductsSection
        params={productsParams}
        currency={currency}
        cols={4}
        emptyMessage="This shop has no products in this category yet."
        onQuickView={onQuickView}
        onAddToCart={onAddToCart}
        onNavigateShop={onNavigateShop as (slug: string) => void}
      />

      {!shopLoading && !shop && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <Package className="size-10 text-muted-foreground" />
          <h3 className="text-lg font-medium">Shop not found</h3>
          <Button type="button" variant="outline" onClick={() => onNavigateShop?.(null)}>
            Back to all shops
          </Button>
        </div>
      )}
    </motion.div>
  )
}

function CategoryChip({
  active,
  onClick,
  label,
  color,
}: {
  active: boolean
  onClick: () => void
  label: string
  color: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
        active
          ? 'text-white shadow-sm'
          : 'border-border bg-background text-foreground hover:bg-accent'
      }`}
      style={active ? { backgroundColor: color, borderColor: color } : undefined}
      aria-pressed={active}
    >
      {label}
    </button>
  )
}
