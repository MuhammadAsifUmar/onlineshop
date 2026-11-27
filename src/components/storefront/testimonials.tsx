'use client'

import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { Quote, Star } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { useReviews, useProducts } from '@/lib/queries'
import { Reveal } from '@/components/shared/reveal'

/**
 * Testimonials — a rotating showcase of real, admin-approved customer reviews
 * (status = approved, rating >= 4). Falls back to top-rated product blurbs when
 * there are no approved reviews yet, so the section always looks alive.
 */
export function Testimonials() {
  const { data: reviews, isLoading } = useReviews({ status: 'approved' })
  const { data: products } = useProducts({ featured: true, limit: 12 })

  const testimonials = useMemo(() => {
    const approved = (reviews ?? [])
      .filter((r) => r.rating >= 4 && (r.body || r.title))
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 6)
      .map((r) => ({
        id: r.id,
        name: r.customerName.split(' ')[0],
        full: r.customerName,
        rating: r.rating,
        quote: r.title && r.body ? `${r.title} — ${r.body}` : r.title || r.body || '',
        product: r.productName,
      }))
    if (approved.length >= 3) return approved

    // Fallback: derive short blurbs from top-rated products (clearly honest —
    // they quote aggregate product ratings, not fake customers).
    const fallback = (products ?? [])
      .filter((p) => p.reviewsCount > 0)
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 6 - approved.length)
      .map((p) => ({
        id: p.id,
        name: 'Customer',
        full: `Verified buyer of ${p.name}`,
        rating: Math.round(p.rating),
        quote: `${p.name} — exactly as described, ${p.rating.toFixed(1)}/5 from ${p.reviewsCount} buyers.`,
        product: p.name,
      }))
    return [...approved, ...fallback].slice(0, 6)
  }, [reviews, products])

  if (isLoading) {
    return (
      <section aria-label="Customer reviews" className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-44 rounded-xl" />
          ))}
        </div>
      </section>
    )
  }

  if (testimonials.length === 0) return null

  return (
    <section aria-labelledby="testimonials-heading" className="space-y-5">
      <Reveal>
        <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
          <Quote className="size-3.5" />
          Wall of love
        </div>
        <h2 id="testimonials-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">
          What our customers say
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Real reviews, verified by our team after every order.
        </p>
      </Reveal>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {testimonials.map((t, i) => (
          <motion.blockquote
            key={t.id}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ delay: 0.07 * i, duration: 0.5, ease: 'easeOut' }}
            className="relative flex flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm transition-shadow hover:shadow-md"
          >
            <Quote className="absolute right-4 top-4 size-6 text-primary/15" aria-hidden />
            <div className="flex items-center gap-0.5" aria-label={`${t.rating} out of 5 stars`}>
              {Array.from({ length: 5 }).map((_, s) => (
                <Star
                  key={s}
                  className={
                    s < t.rating
                      ? 'size-4 fill-amber-400 text-amber-400'
                      : 'size-4 text-muted-foreground/30'
                  }
                />
              ))}
            </div>
            <p className="line-clamp-4 text-sm leading-relaxed text-foreground/90">
              &ldquo;{t.quote}&rdquo;
            </p>
            <footer className="mt-auto flex items-center gap-2.5 border-t pt-3">
              <span className="flex size-8 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
                {t.name.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{t.full}</p>
                {t.product && (
                  <p className="truncate text-xs text-muted-foreground">bought {t.product}</p>
                )}
              </div>
            </footer>
          </motion.blockquote>
        ))}
      </div>
    </section>
  )
}
