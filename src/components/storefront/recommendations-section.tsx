'use client'

import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { Flame, Sparkles, MapPin } from 'lucide-react'
import { ProductCard } from './product-card'
import { useRecommendations } from '@/lib/queries'
import { useLocationStore as useLoc } from '@/lib/location-store'
import type { Product } from '@/lib/types'
import { Reveal } from '@/components/shared/reveal'

function getSessionId(): string {
  if (typeof window === 'undefined') return ''
  try {
    const k = 'ab-visitor-session'
    let id = localStorage.getItem(k) || ''
    if (!id) {
      id = 'randomUUID' in crypto ? crypto.randomUUID() : `v-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
      localStorage.setItem(k, id)
    }
    return id
  } catch {
    return ''
  }
}

type SectionProps = {
  currency: string
  onQuickView: (p: Product) => void
  onAddToCart: (p: Product) => void
  onNavigateShop: (slug: string | null) => void
}

/**
 * RecommendationsRail — a horizontally-scrolling row of recommended products.
 * Powers the three homepage feeds: Trending now, Recommended for you, Near you.
 */
function Rail({
  eyebrow,
  eyebrowIcon,
  title,
  subtitle,
  products,
  loading,
  currency,
  onQuickView,
  onAddToCart,
  onNavigateShop,
}: {
  eyebrow: string
  eyebrowIcon: React.ReactNode
  title: string
  subtitle: string
  products: Product[]
  loading: boolean
  currency: string
  onQuickView: (p: Product) => void
  onAddToCart: (p: Product) => void
  onNavigateShop: (slug: string | null) => void
}) {
  if (!loading && products.length === 0) return null
  return (
    <section aria-labelledby="rail-heading">
      <Reveal>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-6">
          <div>
            <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
              {eyebrowIcon}
              {eyebrow}
            </div>
            <h2 id="rail-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
          </div>
        </div>
      </Reveal>
      <div className="relative">
        <div className="flex gap-4 overflow-x-auto pb-3 snap-x [-ms-overflow-style:none] [scrollbar-width:thin]">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="w-56 shrink-0 snap-start">
                  <div className="h-64 rounded-xl bg-muted animate-pulse" />
                </div>
              ))
            : products.map((p, i) => (
                <motion.div
                  key={p.id}
                  className="w-56 shrink-0 snap-start sm:w-60"
                  initial={{ opacity: 0, y: 8 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.3, delay: Math.min(i * 0.04, 0.2) }}
                >
                  <ProductCard
                    product={p}
                    currency={currency}
                    onQuickView={onQuickView}
                    onAddToCart={onAddToCart}
                    onNavigateShop={(slug) => onNavigateShop(slug)}
                  />
                </motion.div>
              ))}
        </div>
      </div>
    </section>
  )
}

/** All three homepage recommendation feeds. Renders nothing per feed when empty. */
export function RecommendationsSection(props: SectionProps) {
  const cityId = useLoc((s) => s.cityId)
  const cityName = useLoc((s) => s.cityName)
  const sessionId = useMemo(() => getSessionId(), [])

  const trending = useRecommendations('trending', { cityId: cityId || undefined, limit: 10 })
  const foryou = useRecommendations('foryou', { sessionId: sessionId || undefined, limit: 10 })
  const nearyou = useRecommendations('nearyou', { cityId: cityId || undefined, limit: 10 })

  return (
    <>
      <Rail
        eyebrow="Trending now"
        eyebrowIcon={<Flame className="size-3.5" />}
        title="What everyone's viewing"
        subtitle="Most-viewed products across the marketplace in the last week."
        products={trending.data ?? []}
        loading={trending.isLoading}
        {...props}
      />
      {cityId && (
        <Rail
          eyebrow={`Near you${cityName ? ` · ${cityName}` : ''}`}
          eyebrowIcon={<MapPin className="size-3.5" />}
          title="Products near you"
          subtitle={`Local products sourced from your selected city${cityName ? ` (${cityName})` : ''}.`}
          products={nearyou.data ?? []}
          loading={nearyou.isLoading}
          {...props}
        />
      )}
      <Rail
        eyebrow="Recommended for you"
        eyebrowIcon={<Sparkles className="size-3.5" />}
        title="Picked for your taste"
        subtitle="Based on the products you've viewed. The more you browse, the smarter this gets."
        products={foryou.data ?? []}
        loading={foryou.isLoading}
        {...props}
      />
    </>
  )
}
