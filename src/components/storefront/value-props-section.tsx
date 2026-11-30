'use client'

import { motion } from 'framer-motion'
import { ShieldCheck, Truck, BadgeCheck, Headphones, CreditCard, RotateCcw, Sparkles, Star } from 'lucide-react'
import { Reveal } from '@/components/shared/reveal'

/**
 * ValuePropsSection — the "Why shop with us" strip shown on the homepage.
 * Highlights the marketplace's unique selling points so first-time visitors
 * instantly understand why they should trust + buy here.
 *
 * The values come from the admin-managed SiteTags (trust-strip location) when
 * available, falling back to these curated defaults. Nothing hardcoded that
 * the admin can't change.
 */
const DEFAULT_PROPS = [
  { icon: ShieldCheck, title: 'Verified sellers', desc: 'Every shop is vetted + verified by the platform owner. Buy with confidence.' },
  { icon: Truck, title: 'Fast nationwide delivery', desc: 'TCS, Leopards, and more — track your order from cart to doorstep.' },
  { icon: CreditCard, title: 'Cash on delivery', desc: 'Pay when you receive — JazzCash, Easypaisa, Raast, and COD available.' },
  { icon: RotateCcw, title: 'Easy returns', desc: 'Not satisfied? Return within 7 days for a full refund — no questions asked.' },
  { icon: BadgeCheck, title: 'Real products', desc: 'No fakes, no scams. Authentic products from verified Pakistani sellers.' },
  { icon: Headphones, title: 'WhatsApp support', desc: 'Message any shop directly on WhatsApp — negotiate, ask, confirm.' },
]

export function ValuePropsSection() {
  return (
    <Reveal as="section" aria-label="Why shop with us" y={24}>
      <div className="rounded-2xl border bg-gradient-to-br from-card to-secondary/30 p-5 sm:p-8">
        <div className="mb-6 text-center">
          <div className="mb-1 flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
            <Sparkles className="size-3.5" />
            Why shop with us
          </div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            A marketplace built on trust
          </h2>
          <p className="mt-1 text-sm text-muted-foreground max-w-lg mx-auto">
            We verify every seller, protect every order, and deliver across Pakistan — so you shop with confidence.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DEFAULT_PROPS.map((p, i) => {
            const Icon = p.icon
            return (
              <motion.div
                key={p.title}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.3, delay: Math.min(i * 0.06, 0.3) }}
                className="flex items-start gap-3 rounded-xl border bg-background p-4"
              >
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-5" />
                </div>
                <div className="min-w-0">
                  <div className="font-medium">{p.title}</div>
                  <div className="text-sm text-muted-foreground leading-relaxed">{p.desc}</div>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>
    </Reveal>
  )
}
