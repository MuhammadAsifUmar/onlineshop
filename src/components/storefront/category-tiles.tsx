'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { ArrowRight, LayoutGrid } from 'lucide-react'
import { useCategories, useProducts } from '@/lib/queries'
import { Reveal } from '@/components/shared/reveal'

/**
 * CategoryTiles — "Shop by category" grid linking to /category/[slug].
 * Categories come from the DB (admin-managed); product counts are computed
 * live so tiles stay accurate as the catalog grows.
 */

// Deterministic soft gradient per category slug (no images needed).
function gradientFor(slug: string): string {
  const palettes = [
    'from-amber-100 to-amber-200',
    'from-emerald-100 to-emerald-200',
    'from-rose-100 to-rose-200',
    'from-sky-100 to-sky-200',
    'from-violet-100 to-violet-200',
    'from-lime-100 to-lime-200',
    'from-orange-100 to-orange-200',
    'from-teal-100 to-teal-200',
  ]
  let h = 0
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) % 997
  return palettes[h % palettes.length]
}

export function CategoryTiles() {
  const { data: categories } = useCategories()
  const { data: products } = useProducts({ limit: 500 })

  const tiles = (categories ?? []).slice(0, 8).map((c) => {
    const count = (products ?? []).filter(
      (p) => p.isActive && p.category?.toLowerCase() === c.name.toLowerCase()
    ).length
    return { ...c, count }
  })

  if (tiles.length === 0) return null

  return (
    <section aria-labelledby="categories-heading" className="space-y-5">
      <Reveal>
        <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
          <LayoutGrid className="size-3.5" />
          Browse
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="categories-heading" className="text-2xl font-bold tracking-tight sm:text-3xl">
            Shop by category
          </h2>
          <p className="text-sm text-muted-foreground">
            {tiles.length} categor{tiles.length === 1 ? 'y' : 'ies'} · something for every home
          </p>
        </div>
      </Reveal>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {tiles.map((c, i) => (
          <motion.div
            key={c.id}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ delay: 0.05 * i, duration: 0.45, ease: 'easeOut' }}
          >
            <Link
              href={`/category/${c.slug}`}
              className={`group flex h-full flex-col justify-between gap-6 rounded-xl border bg-gradient-to-br p-4 shadow-sm transition-all hover:-translate-y-1 hover:shadow-md ${gradientFor(c.slug)}`}
            >
              <div className="flex items-start justify-between">
                <span className="text-2xl" aria-hidden>
                  {c.icon || '🛍️'}
                </span>
                <ArrowRight className="size-4 text-foreground/40 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
              </div>
              <div>
                <p className="font-semibold leading-tight">{c.name}</p>
                <p className="text-xs text-foreground/60">
                  {c.count > 0 ? `${c.count} product${c.count === 1 ? '' : 's'}` : 'Explore'}
                </p>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  )
}
