'use client'

import { motion, type Variants } from 'framer-motion'
import type { ReactNode } from 'react'

/**
 * Reveal — subtle scroll-triggered entrance animation (fade + slide).
 * Wraps any section content; animates once when it scrolls into view.
 *
 * Usage:
 *   <Reveal>…section…</Reveal>
 *   <Reveal delay={0.1} y={24}>…</Reveal>
 */
const variants: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: (delay: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.21, 0.47, 0.32, 0.98], delay },
  }),
}

export function Reveal({
  children,
  delay = 0,
  y = 20,
  className,
  as = 'div',
}: {
  children: ReactNode
  delay?: number
  y?: number
  className?: string
  as?: 'div' | 'section' | 'li' | 'span'
}) {
  const custom = delay
  const localVariants: Variants =
    y === 20
      ? variants
      : {
          hidden: { opacity: 0, y },
          show: (d: number) => ({
            opacity: 1,
            y: 0,
            transition: { duration: 0.55, ease: [0.21, 0.47, 0.32, 0.98], delay: d },
          }),
        }

  const MotionTag = motion[as] as typeof motion.div

  return (
    <MotionTag
      variants={localVariants}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-60px' }}
      custom={custom}
      className={className}
    >
      {children}
    </MotionTag>
  )
}
