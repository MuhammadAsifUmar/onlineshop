'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bell, CheckCheck, Loader2, Package, UserCheck, Mail, Star, AlertTriangle, CreditCard, Info, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useNotifications, useMarkNotificationRead } from '@/lib/queries'
import { cn } from '@/lib/utils'

const ICON_MAP: Record<string, any> = {
  'order.new': Package,
  'seller.approved': UserCheck,
  'contact.new': Mail,
  'stock.low': AlertTriangle,
  'review.new': Star,
  'payment.received': CreditCard,
  'system': Info,
}

const COLOR_MAP: Record<string, string> = {
  'order.new': 'text-emerald-600 bg-emerald-100',
  'seller.approved': 'text-violet-600 bg-violet-100',
  'contact.new': 'text-blue-600 bg-blue-100',
  'stock.low': 'text-amber-600 bg-amber-100',
  'review.new': 'text-rose-600 bg-rose-100',
  'payment.received': 'text-emerald-600 bg-emerald-100',
  'system': 'text-muted-foreground bg-muted',
}

/**
 * NotificationBell — reusable bell icon with dropdown notification list.
 * Used in both the admin sidebar and the storefront header.
 */
export function NotificationBell({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false)
  const { data, isLoading } = useNotifications()
  const markRead = useMarkNotificationRead()

  const unreadCount = data?.unreadCount ?? 0
  const notifications = data?.notifications ?? []

  const handleMarkAll = () => {
    markRead.mutate({ all: true })
  }

  const handleClick = (n: any) => {
    if (!n.isRead) markRead.mutate({ id: n.id })
    if (n.link) window.open(n.link, '_self')
  }

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size={compact ? 'icon' : 'sm'}
        className={cn('relative', !compact && 'gap-1.5')}
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
      >
        <Bell className={cn('size-4', unreadCount > 0 && 'animate-pulse')} />
        {!compact && unreadCount > 0 && (
          <span className="text-xs font-medium">{unreadCount}</span>
        )}
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </Button>

      <AnimatePresence>
        {open && (
          <>
            {/* Click-outside overlay */}
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />

            {/* Dropdown */}
            <motion.div
              initial={{ opacity: 0, y: -4, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-full mt-2 z-50 w-80 sm:w-96 rounded-xl border bg-popover shadow-xl overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b px-4 py-3">
                <div className="flex items-center gap-2">
                  <Bell className="size-4 text-primary" />
                  <span className="font-semibold text-sm">Notifications</span>
                  {unreadCount > 0 && (
                    <Badge variant="secondary" className="text-xs">{unreadCount} new</Badge>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  {unreadCount > 0 && (
                    <Button variant="ghost" size="sm" onClick={handleMarkAll} className="h-7 text-xs">
                      <CheckCheck className="size-3.5" /> Mark all read
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" onClick={() => setOpen(false)} className="h-7 w-7 p-0">
                    <X className="size-3.5" />
                  </Button>
                </div>
              </div>

              {/* List */}
              <div className="max-h-96 overflow-y-auto">
                {isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="size-5 animate-spin text-muted-foreground" />
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                    <Bell className="size-8 mb-2 opacity-30" />
                    <p className="text-sm">No notifications</p>
                  </div>
                ) : (
                  notifications.map((n: any) => {
                    const Icon = ICON_MAP[n.type] || Info
                    const colorCls = COLOR_MAP[n.type] || COLOR_MAP.system
                    return (
                      <button
                        key={n.id}
                        onClick={() => handleClick(n)}
                        className={cn(
                          'w-full flex items-start gap-3 px-4 py-3 text-left border-b last:border-0 hover:bg-muted/50 transition-colors',
                          !n.isRead && 'bg-primary/5'
                        )}
                      >
                        <div className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg', colorCls)}>
                          <Icon className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className={cn('text-sm truncate', !n.isRead && 'font-semibold')}>
                              {n.title}
                            </span>
                            {!n.isRead && <span className="size-2 rounded-full bg-primary shrink-0" />}
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                            {n.message}
                          </p>
                          <span className="text-[10px] text-muted-foreground/70 mt-1 block">
                            {new Date(n.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </button>
                    )
                  })
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}
