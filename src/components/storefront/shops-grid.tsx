'use client'

import { ArrowRight, Package } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { AspectRatio } from '@/components/ui/aspect-ratio'
import { Skeleton } from '@/components/ui/skeleton'
import type { Shop } from '@/lib/types'

type Props = {
  shops: Shop[]
  loading?: boolean
  onNavigateShop?: (slug: string) => void
  limit?: number
}

export function ShopsGrid({ shops, loading, onNavigateShop, limit }: Props) {
  const list = limit ? shops.slice(0, limit) : shops

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: limit ?? 6 }).map((_, i) => (
          <ShopCardSkeleton key={i} />
        ))}
      </div>
    )
  }

  if (!shops.length) {
    return (
      <div className="rounded-xl border border-dashed py-12 text-center text-muted-foreground">
        No shops available yet.
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {list.map((shop) => (
        <ShopCard key={shop.id} shop={shop} onNavigateShop={onNavigateShop} />
      ))}
    </div>
  )
}

function ShopCard({ shop, onNavigateShop }: { shop: Shop; onNavigateShop?: (slug: string) => void }) {
  const color = shop.color || 'var(--primary)'
  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={() => onNavigateShop?.(shop.slug)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onNavigateShop?.(shop.slug)
        }
      }}
      className="group relative cursor-pointer overflow-hidden py-0 transition-all hover:shadow-md hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      aria-label={`Visit ${shop.name} shop`}
    >
      <div className="relative">
        <AspectRatio ratio={16 / 9}>
          {shop.banner ? (
            <img
              src={shop.banner}
              alt={shop.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div
              className="flex h-full w-full items-center justify-center"
              style={{ backgroundColor: color }}
            >
              <Package className="size-10 text-white/80" />
            </div>
          )}
        </AspectRatio>
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent"
          aria-hidden
        />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-1 p-4 text-white">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-semibold leading-tight">{shop.name}</h3>
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: color, boxShadow: `0 0 0 3px ${color}33` }}
              aria-hidden
            />
          </div>
          {shop.tagline && (
            <p className="line-clamp-1 text-sm text-white/80">{shop.tagline}</p>
          )}
        </div>
        <div
          className="absolute right-3 top-3 rounded-full bg-white/90 px-2 py-1 text-xs font-medium text-foreground shadow-sm backdrop-blur"
        >
          {shop.productCount ?? 0} items
        </div>
      </div>

      <div className="flex flex-col gap-3 p-4">
        {shop.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">{shop.description}</p>
        )}
        <div className="flex items-center justify-between">
          <span
            className="text-xs font-medium uppercase tracking-wide"
            style={{ color }}
          >
            Browse shop
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="group-hover:bg-primary group-hover:text-primary-foreground transition-colors"
            onClick={(e) => {
              e.stopPropagation()
              onNavigateShop?.(shop.slug)
            }}
          >
            Visit
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Button>
        </div>
      </div>
    </Card>
  )
}

function ShopCardSkeleton() {
  return (
    <Card className="overflow-hidden py-0">
      <AspectRatio ratio={16 / 9}>
        <Skeleton className="h-full w-full rounded-none" />
      </AspectRatio>
      <div className="flex flex-col gap-3 p-4">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-2/3" />
        <Skeleton className="h-8 w-24" />
      </div>
    </Card>
  )
}
