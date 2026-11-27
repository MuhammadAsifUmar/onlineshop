'use client'

import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { Eye } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { qk } from '@/lib/queries'
import type { VisitStats } from '@/lib/types'

const SESSION_KEY = 'ab-visitor-session'

/**
 * getOrCreateSessionId — anonymous id (random UUID) kept in localStorage.
 * No cookies, no accounts, no personal data — just a random label so the
 * store can count distinct visitors.
 */
function getOrCreateSessionId(): string {
  try {
    let id = localStorage.getItem(SESSION_KEY)
    if (!id) {
      id =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `v-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
      localStorage.setItem(SESSION_KEY, id)
    }
    return id
  } catch {
    return `v-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  }
}

/**
 * VisitTracker — records an anonymous page view for every storefront route
 * the visitor opens (de-duplicated server-side: same page only counts again
 * after 30 minutes). Also renders the floating "live visitors" pill with the
 * total visitor count — the public counter the admin's customers see.
 *
 * Admin/auth routes are never tracked and never show the pill.
 */
export function VisitTracker() {
  const pathname = usePathname() || '/'
  const queryClient = useQueryClient()
  const lastTracked = useRef<string | null>(null)
  const [stats, setStats] = useState<VisitStats | null>(null)
  const [visible, setVisible] = useState(false)

  // Don't track or show the pill on admin / staff routes
  const isBackoffice = pathname === '/admin' || pathname.startsWith('/admin') || pathname === '/login'

  useEffect(() => {
    if (isBackoffice || !pathname) return
    if (lastTracked.current === pathname) return
    lastTracked.current = pathname

    const sessionId = getOrCreateSessionId()
    const referrer = typeof document !== 'undefined' ? document.referrer || null : null

    let cancelled = false
    fetch('/api/visits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, path: pathname, referrer }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: VisitStats & { recorded?: boolean } | null) => {
        if (cancelled || !data) return
        setStats(data)
        setVisible(true)
        // Share the fresh numbers with the stats bar / footer / admin
        queryClient.setQueryData(qk.visitStats, data)
      })
      .catch(() => {
        /* analytics must never break the page */
      })
    return () => {
      cancelled = true
    }
  }, [pathname, isBackoffice, queryClient])

  // Re-fetch stats periodically so "live now" stays fresh while browsing
  useEffect(() => {
    if (isBackoffice) return
    const id = setInterval(() => {
      fetch('/api/visits')
        .then((r) => (r.ok ? r.json() : null))
        .then((data: VisitStats | null) => {
          if (data) {
            setStats(data)
            queryClient.setQueryData(qk.visitStats, data)
          }
        })
        .catch(() => {})
    }, 60_000)
    return () => clearInterval(id)
  }, [isBackoffice, queryClient])

  if (isBackoffice) return null

  const liveNow = stats?.liveNow ?? 0
  const totalVisitors = stats?.totalVisitors ?? 0
  if (totalVisitors === 0 && liveNow === 0) return null

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ delay: 0.8, type: 'spring', stiffness: 260, damping: 20 }}
          className="fixed bottom-4 left-1/2 z-30 -translate-x-1/2 select-none"
        >
          <div
            className="flex items-center gap-2 rounded-full border bg-card/95 py-2 pl-3 pr-3.5 shadow-lg backdrop-blur supports-[backdrop-filter]:bg-card/85"
            role="status"
            aria-live="polite"
            aria-label={`${liveNow} ${liveNow === 1 ? 'visitor' : 'visitors'} online now, ${totalVisitors.toLocaleString()} total visitors`}
          >
            <span className="relative flex size-2 shrink-0" aria-hidden>
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
            <span className="text-xs font-semibold tabular-nums">
              {liveNow} online
            </span>
            <span className="hidden items-center gap-1 text-xs text-muted-foreground tabular-nums sm:flex">
              ·
              <Eye className="size-3" aria-hidden />
              {totalVisitors.toLocaleString()} visitors
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
