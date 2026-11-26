'use client'

import { useSyncExternalStore } from 'react'
import Link from 'next/link'
import { Clock, X } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { useRecentlyViewed } from '@/lib/recently-viewed-store'
import { formatCurrency } from '@/lib/api'

const emptySubscribe = () => () => {}

/**
 * "Recently viewed" rail (Amazon / AliExpress-style).
 * Fed by the product detail pages; rendered horizontally scrollable.
 * Hidden entirely until the client mounts (localStorage-backed) so there's
 * never a hydration mismatch.
 */
export function RecentlyViewed({ currency = 'Rs. ' }: { currency?: string }) {
  const items = useRecentlyViewed((s) => s.items)
  const clear = useRecentlyViewed((s) => s.clear)
  // Client-only gate: false during SSR, true on the client — no effect needed.
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )

  if (!mounted || items.length === 0) return null

  return (
    <section aria-labelledby="recent-heading">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
            <Clock className="size-3.5" />
            Keep shopping
          </div>
          <h2 id="recent-heading" className="text-xl font-bold tracking-tight sm:text-2xl">
            Recently viewed
          </h2>
        </div>
        <button
          type="button"
          onClick={clear}
          className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <X className="size-3.5" />
          Clear history
        </button>
      </div>

      <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 [scrollbar-width:thin]">
        {items.map((item) => (
          <Link
            key={item.productId}
            href={`/product/${item.slug}`}
            className="group flex w-36 shrink-0 snap-start flex-col gap-2 rounded-lg border bg-card p-2 transition-all hover:shadow-md sm:w-40"
            aria-label={`View ${item.name} again`}
          >
            <div className="aspect-square w-full overflow-hidden rounded-md bg-muted">
              {item.image ? (
                <img
                  src={item.image}
                  alt={item.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <Skeleton className="h-full w-full rounded-md" />
              )}
            </div>
            <p className="line-clamp-2 text-xs font-medium leading-snug">{item.name}</p>
            <p className="text-xs font-semibold text-foreground">
              {formatCurrency(item.price, currency)}
            </p>
          </Link>
        ))}
      </div>
    </section>
  )
}
