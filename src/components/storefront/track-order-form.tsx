'use client'

import { useState } from 'react'
import { Search, Package, Loader2, MessageCircle, CheckCircle2, Truck, Clock, XCircle, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatCurrency, formatShortDate } from '@/lib/api'
import { toWhatsAppUrl } from '@/lib/settings'
import type { SettingsMap } from '@/lib/types'

const STATUS_META: Record<string, { label: string; icon: typeof Package; cls: string }> = {
  pending: { label: 'Pending', icon: Clock, cls: 'text-amber-600 bg-amber-100 border-amber-200' },
  processing: { label: 'Processing', icon: Package, cls: 'text-teal-600 bg-teal-100 border-teal-200' },
  shipped: { label: 'Shipped', icon: Truck, cls: 'text-violet-600 bg-violet-100 border-violet-200' },
  delivered: { label: 'Delivered', icon: CheckCircle2, cls: 'text-emerald-600 bg-emerald-100 border-emerald-200' },
  cancelled: { label: 'Cancelled', icon: XCircle, cls: 'text-rose-600 bg-rose-100 border-rose-200' },
}

const TIMELINE_ORDER = ['pending', 'processing', 'shipped', 'delivered']

type TrackedOrder = {
  orderNumber: string
  status: string
  customerName: string
  city: string
  total: number
  createdAt: string
  items: { name: string; qty: number; price: number; image: string; shopName: string }[]
}

export function TrackOrderForm({ settings }: { settings?: SettingsMap }) {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [order, setOrder] = useState<TrackedOrder | null>(null)
  const [error, setError] = useState<string | null>(null)

  const whatsapp = toWhatsAppUrl(settings?.socialWhatsapp) || 'https://wa.me/923000000000'

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault()
    const token = query.trim()
    if (!token) {
      setError('Please enter your tracking token.')
      return
    }
    setLoading(true)
    setError(null)
    setOrder(null)
    try {
      const res = await fetch(`/api/orders/track?trackingToken=${encodeURIComponent(token)}`)
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Order not found.')
        setLoading(false)
        return
      }
      setOrder(data)
    } catch {
      setError('Failed to look up order. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const whatsappMessage = order
    ? `${whatsapp}?text=${encodeURIComponent(`Assalamualaikum! I want to confirm my order ${order.orderNumber} (status: ${order.status}). Can you please confirm it?`)}`
    : `${whatsapp}?text=${encodeURIComponent('Assalamualaikum! I want to confirm my order. My order number is: ')}`

  return (
    <div className="space-y-5">
      {/* Search form */}
      <form onSubmit={handleTrack} className="space-y-2">
        <label htmlFor="track-input" className="text-sm font-medium">
          Enter your secure tracking token
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="track-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="32-character token from checkout"
              className="pl-9"
              autoComplete="off"
            />
          </div>
          <Button type="submit" disabled={loading} className="shrink-0">
            {loading ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
            Track order
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Your tracking token is shown once after checkout. Keep it private.
        </p>
      </form>

      {/* Error */}
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <p className="font-medium">{error}</p>
          <p className="mt-1 text-rose-700">
            Can&apos;t find it? Message us on WhatsApp with your order details:
          </p>
          <Button asChild size="sm" className="mt-2 bg-emerald-600 hover:bg-emerald-700 text-white">
            <a href={whatsappMessage} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="size-4" />
              Message us on WhatsApp
            </a>
          </Button>
        </div>
      )}

      {/* Result */}
      {order && (
        <div className="space-y-4">
          {/* Status banner */}
          <div className="rounded-lg border bg-card p-4">
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <div className="text-xs text-muted-foreground">Order</div>
                <div className="font-mono font-semibold text-lg">{order.orderNumber}</div>
                <div className="text-sm text-muted-foreground mt-0.5">
                  Placed {formatShortDate(order.createdAt)} · Shipping to {order.city}
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md border text-sm font-medium ${
                  STATUS_META[order.status]?.cls || 'bg-muted text-muted-foreground border'
                }`}
              >
                {(() => {
                  const Icon = STATUS_META[order.status]?.icon || Package
                  return <Icon className="size-4" />
                })()}
                {STATUS_META[order.status]?.label || order.status}
              </span>
            </div>
          </div>

          {/* Timeline */}
          {order.status !== 'cancelled' && (
            <div className="rounded-lg border bg-card p-4">
              <h3 className="text-sm font-semibold mb-4">Order progress</h3>
              <ol className="flex items-center justify-between gap-1">
                {TIMELINE_ORDER.map((step, i) => {
                  const currentIndex = TIMELINE_ORDER.indexOf(order.status)
                  const reached = i <= currentIndex
                  const Icon = STATUS_META[step].icon
                  return (
                    <li key={step} className="flex-1 flex items-center">
                      <div className="flex flex-col items-center gap-1 flex-1">
                        <div
                          className={`size-9 rounded-full flex items-center justify-center border-2 ${
                            reached
                              ? 'bg-primary text-primary-foreground border-primary'
                              : 'bg-muted text-muted-foreground border-border'
                          }`}
                        >
                          <Icon className="size-4" />
                        </div>
                        <span className={`text-xs ${reached ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>
                          {STATUS_META[step].label}
                        </span>
                      </div>
                      {i < TIMELINE_ORDER.length - 1 && (
                        <div
                          className={`h-0.5 flex-1 -mt-5 ${i < currentIndex ? 'bg-primary' : 'bg-border'}`}
                          aria-hidden
                        />
                      )}
                    </li>
                  )
                })}
              </ol>
            </div>
          )}

          {/* Items */}
          <div className="rounded-lg border bg-card p-4">
            <h3 className="text-sm font-semibold mb-3">Items ({order.items.length})</h3>
            <ul className="space-y-2.5">
              {order.items.map((it, i) => (
                <li key={i} className="flex items-center gap-3 text-sm">
                  <div className="size-12 rounded-md overflow-hidden border bg-muted shrink-0">
                    {it.image && <img src={it.image} alt={it.name} className="h-full w-full object-cover" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{it.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {it.qty} × {formatCurrency(it.price, 'Rs. ')} · {it.shopName}
                    </div>
                  </div>
                  <div className="font-medium tabular-nums shrink-0">
                    {formatCurrency(it.price * it.qty, 'Rs. ')}
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t mt-3 pt-3 flex justify-between font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{formatCurrency(order.total, 'Rs. ')}</span>
            </div>
          </div>

          {/* WhatsApp confirm */}
          <div className="rounded-lg border-2 border-emerald-300 bg-emerald-50 p-4">
            <div className="flex items-start gap-3">
              <div className="size-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <MessageCircle className="size-5" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium text-emerald-900">Please message us to confirm your order</h3>
                <p className="text-sm text-emerald-800 mt-1">
                  Send us your order number on WhatsApp and we&apos;ll confirm it right away. This helps
                  us prevent fake orders and ensures your parcel ships on time.
                </p>
                <Button asChild className="mt-3 bg-emerald-600 hover:bg-emerald-700 text-white">
                  <a href={whatsappMessage} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="size-4" />
                    Confirm order on WhatsApp
                    <ChevronRight className="size-4" />
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* If no result yet, show the WhatsApp confirm prominently */}
      {!order && !error && (
        <div className="rounded-lg border-2 border-emerald-300 bg-emerald-50 p-4">
          <div className="flex items-start gap-3">
            <div className="size-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <MessageCircle className="size-5" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-emerald-900">Please message us to confirm your order</h3>
              <p className="text-sm text-emerald-800 mt-1">
                Send us your order number on WhatsApp and we&apos;ll confirm it right away. This helps
                us prevent fake orders and ensures your parcel ships on time.
              </p>
              <Button asChild className="mt-3 bg-emerald-600 hover:bg-emerald-700 text-white">
                <a href={whatsappMessage} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="size-4" />
                  Message us on WhatsApp
                  <ChevronRight className="size-4" />
                </a>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
