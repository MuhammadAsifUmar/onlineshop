'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { ChevronDown, ArrowRight, Package } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { useCategories, useProducts } from '@/lib/queries'
import { formatCurrency } from '@/lib/api'

// Per-category descriptions shown in the mega-menu
const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  honey: 'Sidr, Palosa, Acacia & more',
  'desi-ghee': 'Bilona cow + buffalo',
  'peshawari-chappal': 'Handcrafted leather',
  'dry-fruits': 'Walnuts, chilgoza, almonds',
  'herbal-unani': 'Shilajit, kalonji oil',
  'textiles-khaddar': 'Khaddar, shawls',
  'gift-hampers': 'Curated gift boxes',
}

/**
 * Categories mega-menu — hovers open after a short delay, showing a preview of
 * products in each category. Click a category to go to its full browse page.
 * Used in the storefront header (desktop only; mobile uses the Sheet menu).
 */
export function CategoriesMegaMenu() {
  const [open, setOpen] = useState(false)
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const { data: categories, isLoading: catsLoading } = useCategories()
  // Fetch a reasonable batch of active products; we filter by category client-side.
  const { data: allProducts } = useProducts({ active: 'true', limit: 200 })

  // The hovered category is tracked in state, but defaults to the first category
  // synchronously when the menu opens — no effect, no lint error.
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null)
  const firstSlug = categories?.[0]?.slug ?? null
  const effectiveSlug = hoveredSlug ?? firstSlug
  const effectiveCategory = categories?.find((c) => c.slug === effectiveSlug)?.name ?? null

  // Open after a 150ms hover delay (prevents accidental opens on mouse-traverse).
  const scheduleOpen = () => {
    if (closeTimer.current) { clearTimeout(closeTimer.current); closeTimer.current = null }
    if (openTimer.current) clearTimeout(openTimer.current)
    openTimer.current = setTimeout(() => setOpen(true), 120)
  }
  // Close after a 200ms hover-out delay (prevents accidental closes when moving mouse).
  const scheduleClose = () => {
    if (openTimer.current) { clearTimeout(openTimer.current); openTimer.current = null }
    if (closeTimer.current) clearTimeout(closeTimer.current)
    closeTimer.current = setTimeout(() => {
      setOpen(false)
      setHoveredSlug(null)
    }, 200)
  }

  useEffect(() => {
    return () => {
      if (openTimer.current) clearTimeout(openTimer.current)
      if (closeTimer.current) clearTimeout(closeTimer.current)
    }
  }, [])

  const previewProducts = (allProducts ?? [])
    .filter((p) => p.category === effectiveCategory)
    .slice(0, 4)

  return (
    <div
      className="relative"
      onMouseEnter={scheduleOpen}
      onMouseLeave={scheduleClose}
    >
      <Button
        variant="ghost"
        size="sm"
        className="gap-1"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
      >
        Categories
        <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} />
      </Button>

      {/* Mega-menu panel */}
      {open && (
        <div
          className="absolute left-0 top-full z-50 pt-1"
          onMouseEnter={scheduleOpen}
          onMouseLeave={scheduleClose}
        >
          <div className="w-[640px] max-w-[calc(100vw-2rem)] rounded-lg border bg-popover shadow-lg overflow-hidden">
            <div className="grid grid-cols-[200px_1fr]">
              {/* Left: category list */}
              <div className="border-r bg-muted/30 p-2 max-h-[420px] overflow-y-auto">
                {catsLoading ? (
                  <div className="space-y-1 p-2">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-7 w-full" />
                    ))}
                  </div>
                ) : !categories || categories.length === 0 ? (
                  <div className="px-3 py-6 text-sm text-muted-foreground text-center">
                    No categories yet.
                  </div>
                ) : (
                  categories.map((c) => (
                    <Link
                      key={c.id}
                      href={`/category/${c.slug}`}
                      onMouseEnter={() => setHoveredSlug(c.slug)}
                      onClick={() => {
                        setOpen(false)
                        setHoveredSlug(null)
                      }}
                      className={cn(
                        'flex items-center justify-between rounded-md px-3 py-2 text-sm transition-colors',
                        effectiveSlug === c.slug
                          ? 'bg-primary text-primary-foreground'
                          : 'hover:bg-accent'
                      )}
                    >
                      <span className="truncate">{c.name}</span>
                      <ArrowRight
                        className={cn(
                          'size-3.5 shrink-0 transition-opacity',
                          effectiveSlug === c.slug ? 'opacity-100' : 'opacity-0'
                        )}
                      />
                    </Link>
                  ))
                )}
              </div>

              {/* Right: product preview for the hovered category */}
              <div className="p-4">
                {effectiveSlug && categories ? (
                  <>
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <div className="text-sm font-semibold">
                          {effectiveCategory}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {CATEGORY_DESCRIPTIONS[effectiveSlug] || 'Browse products'}
                        </div>
                      </div>
                      <Link
                        href={`/category/${effectiveSlug}`}
                        onClick={() => setOpen(false)}
                        className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1"
                      >
                        View all <ArrowRight className="size-3" />
                      </Link>
                    </div>
                    {previewProducts.length === 0 ? (
                      <div className="flex items-center justify-center h-32 text-sm text-muted-foreground">
                        Loading products…
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        {previewProducts.map((p) => (
                          <Link
                            key={p.id}
                            href={`/category/${effectiveSlug}`}
                            onClick={() => setOpen(false)}
                            className="group flex items-center gap-2.5 rounded-md border p-2 hover:border-primary/50 hover:bg-accent/50 transition-colors"
                          >
                            <div className="size-12 rounded-md overflow-hidden border bg-muted shrink-0">
                              {p.image && (
                                <img
                                  src={p.image}
                                  alt={p.name}
                                  loading="lazy"
                                  className="h-full w-full object-cover"
                                />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-medium line-clamp-2 group-hover:text-primary transition-colors">
                                {p.name}
                              </div>
                              <div className="text-xs font-semibold text-primary mt-0.5 tabular-nums">
                                {formatCurrency(p.price, 'Rs. ')}
                              </div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex items-center justify-center h-32 text-sm text-muted-foreground">
                    <Package className="size-5 mr-2" /> Hover a category to see products
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
