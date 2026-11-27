'use client'

import { motion } from 'framer-motion'
import { resolveTagIcon } from '@/lib/tag-icons'
import { useSettings, useSiteTags } from '@/lib/queries'
import { toWhatsAppUrl, substituteTagText } from '@/lib/settings'
import { formatCurrency } from '@/lib/api'
import type { SiteTag } from '@/lib/types'

/**
 * TrustStrip — Daraz/Amazon-style service promise bar right under the hero.
 * 100% admin-controlled: every card ("Free Delivery", "Cash on Delivery", …)
 * comes from the Tags & Badges manager — label, sub-text, icon, color, order
 * and visibility. Admin can add unlimited new tags.
 * Dynamic placeholders in the sub-text ({{freeThreshold}}, {{whatsapp}})
 * stay in sync with the admin's settings automatically.
 */
export function TrustStrip() {
  const { data: settings } = useSettings()
  const { data: tags } = useSiteTags(true, 'trust-strip')

  const currency = settings?.currency || '$'
  const freeThreshold = parseFloat(settings?.shippingFreeThreshold || '0')
  const whatsappUrl = toWhatsAppUrl(settings?.socialWhatsapp)
  const whatsappDisplay = whatsappUrl ? `+${whatsappUrl.replace('https://wa.me/', '')}` : ''

  // Fallback (fresh install before the tags API answers): classic promises.
  if (!tags || tags.length === 0) {
    return <TrustStripFallback />
  }

  return (
    <section
      aria-label="Why shop with us"
      className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-5"
    >
      {tags.map((tag, i) => {
        const Icon = resolveTagIcon(tag.icon)
        const text = substituteTagText(tag.text, {
          freeThreshold: freeThreshold > 0 ? formatCurrency(freeThreshold, currency) : '',
          whatsapp: whatsappDisplay,
        })
        const inner = (
          <>
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-full transition-colors sm:size-10"
              style={{ backgroundColor: `${tag.color}1a`, color: tag.color }}
            >
              <Icon className="size-4 sm:size-5" />
            </span>
            <div className="min-w-0">
              <p className="line-clamp-2 text-xs font-semibold leading-tight sm:truncate sm:text-sm">
                {tag.label}
              </p>
              {text && (
                <p className="line-clamp-2 text-[11px] leading-tight text-muted-foreground sm:truncate sm:text-xs">
                  {text}
                </p>
              )}
            </div>
          </>
        )
        const cls =
          'group flex items-center gap-3 rounded-xl border bg-card p-3 shadow-sm transition-all hover:shadow-md hover:-translate-y-0.5'

        return tag.link ? (
          <motion.a
            key={tag.id}
            href={tag.link}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 * i, duration: 0.45, ease: 'easeOut' }}
            className={cls}
          >
            {inner}
          </motion.a>
        ) : (
          <motion.div
            key={tag.id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 * i, duration: 0.45, ease: 'easeOut' }}
            className={cls}
          >
            {inner}
          </motion.div>
        )
      })}
    </section>
  )
}

/** Minimal pre-data fallback so the layout never flashes empty. */
function TrustStripFallback() {
  return (
    <section aria-label="Why shop with us" className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-5">
      {['Cash on Delivery', 'Free Delivery', '100% Authentic', 'Easy Returns', 'Secure Packaging'].map(
        (label, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 * i, duration: 0.45, ease: 'easeOut' }}
            className="flex items-center gap-3 rounded-xl border bg-card p-3 shadow-sm"
          >
            <span className="size-10 shrink-0 rounded-full bg-primary/10" />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold sm:text-sm">{label}</p>
            </div>
          </motion.div>
        )
      )}
    </section>
  )
}

/** Reserved-tag lookup used by product cards (label of key="free-shipping"). */
export function findTagByKey(tags: SiteTag[] | undefined, key: string): SiteTag | undefined {
  return tags?.find((t) => t.key === key && t.isActive)
}
