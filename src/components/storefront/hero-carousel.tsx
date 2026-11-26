'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { HeroSlide } from '@/lib/types'

type Props = {
  slides: HeroSlide[]
  onCtaClick?: (link: string) => void
}

/**
 * Auto-rotating hero carousel with framer-motion transitions.
 * Pauses on hover/focus. Shows slide dots and arrow controls.
 */
export function HeroCarousel({ slides, onCtaClick }: Props) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  const count = slides?.length ?? 0

  useEffect(() => {
    if (paused || count <= 1) return
    const t = setInterval(() => {
      setIndex((i) => (i + 1) % count)
    }, 5000)
    return () => clearInterval(t)
  }, [paused, count])

  if (!count) return null

  const slide = slides[Math.min(index, count - 1)]

  const go = (next: number) => setIndex((next + count) % count)

  return (
    <section
      className="relative w-full overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Featured promotions"
    >
      <div
        className="relative min-h-[280px] sm:min-h-[360px] md:min-h-[440px]"
        // No image → dark brand gradient so white text stays readable.
        style={
          slide.image
            ? { backgroundColor: slide.bgColor || 'var(--primary)' }
            : undefined
        }
      >
        {!slide.image && (
          <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/90 to-amber-800" aria-hidden />
        )}
        <AnimatePresence mode="wait">
          <motion.div
            key={slide.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="absolute inset-0"
          >
            {slide.image && (
              <motion.img
                src={slide.image}
                alt={slide.title}
                className="absolute inset-0 h-full w-full object-cover"
                loading="eager"
                // Ken Burns — slow zoom while the slide is on screen
                initial={{ scale: 1 }}
                animate={{ scale: 1.1 }}
                transition={{ duration: 6.5, ease: 'easeOut' }}
              />
            )}
            <div
              className={cn(
                'absolute inset-0',
                slide.image ? 'bg-gradient-to-r from-black/60 via-black/30 to-transparent' : ''
              )}
              aria-hidden
            />
          </motion.div>
        </AnimatePresence>

        <div className="relative z-10 mx-auto flex h-full min-h-[280px] max-w-7xl flex-col justify-center gap-4 px-6 py-12 sm:min-h-[360px] sm:px-12 md:min-h-[440px] md:px-16">
          <AnimatePresence mode="wait">
            <motion.div
              key={`text-${slide.id}`}
              initial="hidden"
              animate="show"
              exit="hidden"
              variants={{
                hidden: { opacity: 0, y: 16 },
                show: { opacity: 1, y: 0, transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
              }}
              className="max-w-2xl"
            >
              <motion.h2
                variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}
                className="text-3xl font-bold leading-tight text-white sm:text-4xl md:text-5xl"
              >
                {slide.title}
              </motion.h2>
              {slide.subtitle && (
                <motion.p
                  variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}
                  className="mt-3 text-base text-white/90 sm:text-lg md:text-xl"
                >
                  {slide.subtitle}
                </motion.p>
              )}
              {slide.ctaText && (
                <motion.div
                  variants={{ hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } }}
                  className="mt-6"
                >
                  <Button
                    type="button"
                    size="lg"
                    onClick={() => onCtaClick?.(slide.ctaLink)}
                    className="bg-white text-foreground shadow-md hover:bg-white/90"
                  >
                    {slide.ctaText}
                  </Button>
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Arrow controls (desktop) */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label="Previous slide"
              className="absolute left-3 top-1/2 hidden -translate-y-1/2 items-center justify-center rounded-full bg-white/20 p-2 text-white backdrop-blur transition hover:bg-white/30 md:flex"
            >
              <ChevronLeft className="size-6" />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label="Next slide"
              className="absolute right-3 top-1/2 hidden -translate-y-1/2 items-center justify-center rounded-full bg-white/20 p-2 text-white backdrop-blur transition hover:bg-white/30 md:flex"
            >
              <ChevronRight className="size-6" />
            </button>
          </>
        )}
      </div>

      {/* Dots */}
      {count > 1 && (
        <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 gap-2">
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => go(i)}
              aria-label={`Go to slide ${i + 1}`}
              aria-current={i === index}
              className={`h-2 rounded-full transition-all ${
                i === index ? 'w-6 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'
              }`}
            />
          ))}
        </div>
      )}
    </section>
  )
}

export function HeroCarouselSkeleton() {
  return (
    <div className="h-[280px] w-full animate-pulse bg-accent sm:h-[360px] md:h-[440px]" />
  )
}
