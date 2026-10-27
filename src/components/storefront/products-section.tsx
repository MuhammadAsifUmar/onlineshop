'use client'

import { useProducts } from '@/lib/queries'
import type { Product } from '@/lib/types'
import { ProductCard, ProductCardSkeleton } from './product-card'

type Props = {
  params?: Record<string, any>
  title?: string
  subtitle?: string
  currency?: string
  cols?: 2 | 3 | 4
  emptyMessage?: string
  onQuickView?: (product: Product) => void
  onAddToCart?: (product: Product) => void
  onNavigateShop?: (slug: string) => void
  /** Optional header action (e.g. "View all" button) */
  headerAction?: React.ReactNode
}

const colsClass: Record<number, string> = {
  2: 'grid-cols-2 lg:grid-cols-2',
  3: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-3',
  4: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
}

export function ProductsSection({
  params,
  title,
  subtitle,
  currency = '$',
  cols = 4,
  emptyMessage = 'No products found.',
  onQuickView,
  onAddToCart,
  onNavigateShop,
  headerAction,
}: Props) {
  const { data, isLoading, isError } = useProducts(params)
  const products = data ?? []

  const skeletonCount = Math.min(params?.limit ?? 8, 8)

  return (
    <section className="w-full">
      {(title || headerAction) && (
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
          <div>
            {title && (
              <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h2>
            )}
            {subtitle && (
              <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
            )}
          </div>
          {headerAction}
        </div>
      )}

      {isError ? (
        <div className="rounded-xl border border-dashed py-12 text-center text-muted-foreground">
          Couldn&apos;t load products. Please try again later.
        </div>
      ) : isLoading ? (
        <div className={`grid ${colsClass[cols]} gap-3 sm:gap-4`}>
          {Array.from({ length: skeletonCount }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-xl border border-dashed py-12 text-center text-muted-foreground">
          {emptyMessage}
        </div>
      ) : (
        <div className={`grid ${colsClass[cols]} gap-3 sm:gap-4`}>
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              currency={currency}
              onQuickView={onQuickView}
              onAddToCart={onAddToCart}
              onNavigateShop={onNavigateShop}
            />
          ))}
        </div>
      )}
    </section>
  )
}
