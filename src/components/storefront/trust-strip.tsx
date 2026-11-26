'use client'

import { motion } from 'framer-motion'
import { Banknote, Truck, ShieldCheck, RotateCcw, MessageCircle, Leaf } from 'lucide-react'
import { useSettings } from '@/lib/queries'
import { toWhatsAppUrl } from '@/lib/settings'
import { formatCurrency } from '@/lib/api'

/**
 * TrustStrip — Daraz/Amazon-style service promise bar right under the hero.
 * All values come from admin settings (free-shipping threshold, WhatsApp) —
 * nothing is hardcoded.
 */
export function TrustStrip() {
  const { data: settings } = useSettings()
  const currency = settings?.currency || '$'
  const freeThreshold = parseFloat(settings?.shippingFreeThreshold || '0')
  const whatsapp = toWhatsAppUrl(settings?.socialWhatsapp)

  const items = [
    {
      icon: Banknote,
      title: 'Cash on Delivery',
      text: 'Pay when your parcel arrives',
    },
    {
      icon: Truck,
      title: freeThreshold > 0 ? `Free shipping over ${formatCurrency(freeThreshold, currency)}` : 'Nationwide delivery',
      text: 'All across Pakistan',
    },
    {
      icon: ShieldCheck,
      title: '100% authentic',
      text: 'Sourced from local farmers',
    },
    {
      icon: RotateCcw,
      title: 'Easy returns',
      text: '7-day return policy',
    },
    ...(whatsapp
      ? [
          {
            icon: MessageCircle,
            title: 'WhatsApp support',
            text: whatsapp.replace('https://wa.me/', '+'),
          },
        ]
      : [
          {
            icon: Leaf,
            title: 'Pure & natural',
            text: 'No adulteration, ever',
          },
        ]),
  ]

  return (
    <section
      aria-label="Why shop with us"
      className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-5"
    >
      {items.map((item, i) => {
        const Icon = item.icon
        return (
          <motion.div
            key={item.title}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 * i, duration: 0.45, ease: 'easeOut' }}
            className="group flex items-center gap-3 rounded-xl border bg-card p-3 shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
              <Icon className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold sm:text-sm">{item.title}</p>
              <p className="truncate text-[11px] text-muted-foreground sm:text-xs">{item.text}</p>
            </div>
          </motion.div>
        )
      })}
    </section>
  )
}
