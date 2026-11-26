'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, useInView } from 'framer-motion'
import { Package, Store, Star, HeartHandshake, Users } from 'lucide-react'
import { useShops, useProducts, useReviews, useVisitStats } from '@/lib/queries'
import { Reveal } from '@/components/shared/reveal'

/**
 * CountUp — animates a number from 0 to target when it scrolls into view.
 */
function CountUp({ target, suffix = '', decimals = 0 }: { target: number; suffix?: string; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!inView || target <= 0) return
    const duration = 1400
    const start = performance.now()
    let raf: number
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      // easeOutCubic for a satisfying deceleration
      const eased = 1 - Math.pow(1 - t, 3)
      setValue(target * eased)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, target])

  return (
    <span ref={ref} className="tabular-nums">
      {value.toFixed(decimals)}
      {suffix}
    </span>
  )
}

/**
 * StatsBar — animated live marketplace stats (products, shops, reviews, rating).
 * Counts are computed from real data — they grow automatically as the store grows.
 */
export function StatsBar() {
  const { data: shops } = useShops()
  const { data: products } = useProducts({ limit: 500 })
  const { data: reviews } = useReviews({ status: 'approved' })
  const { data: visitStats } = useVisitStats()

  const activeProducts = (products ?? []).filter((p) => p.isActive).length
  const activeShops = (shops ?? []).filter((s) => s.isActive).length
  const approvedReviews = reviews ?? []
  const totalReviews = approvedReviews.length + (products ?? []).reduce((s, p) => s + (p.reviewsCount || 0), 0)
  const avgRating =
    approvedReviews.length > 0
      ? approvedReviews.reduce((s, r) => s + r.rating, 0) / approvedReviews.length
      : (products ?? []).length > 0
      ? (products ?? []).reduce((s, p) => s + (p.rating || 0), 0) / (products ?? []).length
      : 0

  const stats = [
    { icon: Users, value: visitStats?.totalVisitors ?? 0, label: 'Happy visitors', suffix: '' },
    { icon: Package, value: activeProducts, label: 'Products', suffix: '' },
    { icon: Store, value: activeShops, label: 'Shops', suffix: '' },
    { icon: HeartHandshake, value: totalReviews, label: 'Happy reviews', suffix: '+' },
    { icon: Star, value: avgRating, label: 'Average rating', suffix: ' ★', decimals: 1 },
  ]

  return (
    <Reveal as="section" className="sm:rounded-2xl" y={24}>
      <div className="grid grid-cols-2 gap-3 rounded-2xl border bg-gradient-to-br from-card to-secondary/40 p-5 shadow-sm sm:grid-cols-3 lg:grid-cols-5 sm:p-6">
        {stats.map((s) => {
          const Icon = s.icon
          return (
            <motion.div
              key={s.label}
              className="flex flex-col items-center gap-1 text-center"
              whileHover={{ scale: 1.04 }}
              transition={{ type: 'spring', stiffness: 300, damping: 18 }}
            >
              <span className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Icon className="size-4" />
              </span>
              <span className="text-2xl font-bold tracking-tight sm:text-3xl">
                <CountUp target={s.value} suffix={s.suffix} decimals={s.decimals ?? 0} />
              </span>
              <span className="text-xs text-muted-foreground">{s.label}</span>
            </motion.div>
          )
        })}
      </div>
    </Reveal>
  )
}
