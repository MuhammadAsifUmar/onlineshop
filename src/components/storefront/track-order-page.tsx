'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search, Package, Loader2, MessageCircle, CheckCircle2, Truck, Clock,
  XCircle, ChevronRight, Phone, Mail, Hash, LogIn, User, Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { formatCurrency, formatShortDate } from '@/lib/api'
import { useCustomer } from '@/lib/customer-store'
import { useSettings } from '@/lib/queries'
import { toWhatsAppUrl } from '@/lib/settings'

const STATUS_META: Record<string, { label: string; icon: typeof Package; cls: string }> = {
  pending: { label: 'Pending', icon: Clock, cls: 'text-amber-600 bg-amber-100 border-amber-200' },
  processing: { label: 'Processing', icon: Package, cls: 'text-teal-600 bg-teal-100 border-teal-200' },
  shipped: { label: 'Shipped', icon: Truck, cls: 'text-violet-600 bg-violet-100 border-violet-200' },
  delivered: { label: 'Delivered', icon: CheckCircle2, cls: 'text-emerald-600 bg-emerald-100 border-emerald-200' },
  cancelled: { label: 'Cancelled', icon: XCircle, cls: 'text-rose-600 bg-rose-100 border-rose-200' },
}

const TIMELINE = ['pending', 'processing', 'shipped', 'delivered']

type TrackedOrder = {
  id: string
  orderNumber: string
  status: string
  customerName: string
  customerPhone: string
  city: string
  address: string
  total: number
  subtotal: number
  shipping: number
  discountAmount: number
  createdAt: string
  shippedAt: string | null
  deliveredAt: string | null
  deliveryDays: number | null
  trackingNumber: string | null
  courierSlug: string | null
  paymentStatus: string
  paymentMethod: string | null
  items: { name: string; qty: number; price: number; image: string; shopName: string }[]
}

/**
 * TrackOrderPage — unified, easy order tracking.
 *
 *   - Signed-in customers: their orders load automatically (by phone/email).
 *   - Guests: type order number OR phone OR email — any one works.
 *   - Results: rich order cards with status timeline, items, courier, WhatsApp confirm.
 */
export function TrackOrderPage() {
  const router = useRouter()
  const { data: settings } = useSettings()
  const customer = useCustomer((s) => s.profile)
  const signOut = useCustomer((s) => s.signOut)

  const [query, setQuery] = useState('')
  const [mode, setMode] = useState<'order' | 'phone' | 'email'>('order')
  const [loading, setLoading] = useState(false)
  const [orders, setOrders] = useState<TrackedOrder[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [autoLoaded, setAutoLoaded] = useState(false)

  const whatsapp = toWhatsAppUrl(settings?.socialWhatsapp) || 'https://wa.me/923000000000'

  // Auto-load the signed-in customer's orders by phone (or email).
  useEffect(() => {
    if (autoLoaded) return
    if (customer?.phone) {
      setAutoLoaded(true)
      void lookup('phone', customer.phone)
    } else if (customer?.email) {
      setAutoLoaded(true)
      void lookup('email', customer.email)
    }
  }, [customer, autoLoaded])

  // Auto-detect the mode from what the user typed.
  const detectMode = (val: string): 'order' | 'phone' | 'email' => {
    const v = val.trim()
    if (!v) return 'order'
    // Order numbers contain letters (e.g. MM-XXX) or are very short
    if (/^[a-z]{2,4}[-_]/i.test(v) || (v.length < 30 && /[a-z]/i.test(v) && !v.includes('@'))) return 'order'
    if (v.includes('@')) return 'email'
    return 'phone'
  }

  const lookup = async (kind: 'order' | 'phone' | 'email', value: string) => {
    setLoading(true)
    setError(null)
    setOrders(null)
    try {
      const v = value.trim()
      const qs = new URLSearchParams()
      qs.set(kind, v)
      const res = await fetch(`/api/orders/by-customer?${qs.toString()}`)
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'No orders found.')
        setLoading(false)
        return
      }
      const list = Array.isArray(data) ? data : [data]
      setOrders(list as TrackedOrder[])
    } catch {
      setError('Failed to look up orders. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const v = query.trim()
    if (!v) {
      setError('Please enter your order number, phone, or email.')
      return
    }
    const kind = detectMode(v)
    setMode(kind)
    void lookup(kind, v)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-background to-orange-50">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link href="/" className="flex items-center gap-2 font-bold">
            <Package className="size-5 text-primary" />
            Track order
          </Link>
          {customer?.phone ? (
            <div className="flex items-center gap-2">
              <span className="hidden text-sm text-muted-foreground sm:inline">
                Signed in as <strong className="text-foreground">{customer.name}</strong>
              </span>
              <Button variant="ghost" size="sm" onClick={() => router.push('/account')}>My account</Button>
              <Button variant="ghost" size="sm" onClick={() => { signOut(); setOrders(null); setAutoLoaded(false) }}>
                Sign out
              </Button>
            </div>
          ) : (
            <Button asChild variant="ghost" size="sm">
              <Link href="/account/login"><LogIn className="size-4" /> Sign in</Link>
            </Button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6 sm:py-10 space-y-6">
        {/* Hero */}
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <div className="size-14 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center shadow-lg">
              <Package className="size-7" />
            </div>
          </div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Track your order</h1>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Enter your <strong>order number</strong>, <strong>phone number</strong>, or <strong>email</strong> — any one works. We&apos;ll find your orders instantly.
          </p>
        </div>

        {/* Signed-in banner */}
        {customer?.phone && !orders && !loading && !error && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border bg-emerald-50 border-emerald-200 p-4 flex items-center gap-3">
            <Sparkles className="size-5 text-emerald-600 shrink-0" />
            <div className="flex-1 text-sm text-emerald-900">
              Hi <strong>{customer.name}</strong>! You&apos;re signed in — we&apos;re loading your orders by phone <strong>{customer.phone}</strong>.
            </div>
          </motion.div>
        )}

        {/* Search form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setMode(detectMode(e.target.value)) }}
                placeholder="Order number, phone, or email…"
                className="pl-9 h-12 text-base"
                autoComplete="off"
                autoFocus
              />
            </div>
            <Button type="submit" size="lg" disabled={loading} className="shrink-0 h-12">
              {loading ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
              Track
            </Button>
          </div>
          {/* Mode hint */}
          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
            {mode === 'order' && <><Hash className="size-3" /> Looking up by order number</>}
            {mode === 'phone' && <><Phone className="size-3" /> Looking up by phone number</>}
            {mode === 'email' && <><Mail className="size-3" /> Looking up by email</>}
          </div>
          {/* Quick example chips */}
          {!orders && !loading && (
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="text-muted-foreground">Try:</span>
              <button type="button" onClick={() => { setQuery('03XX-XXXXXXX'); setMode('phone') }} className="rounded-full border px-2 py-0.5 hover:bg-accent">phone</button>
              <button type="button" onClick={() => { setQuery('MM-XXXX-XXX'); setMode('order') }} className="rounded-full border px-2 py-0.5 hover:bg-accent">order number</button>
              <button type="button" onClick={() => { setQuery('you@email.com'); setMode('email') }} className="rounded-full border px-2 py-0.5 hover:bg-accent">email</button>
            </div>
          )}
        </form>

        {/* Error */}
        {error && (
          <Card className="border-rose-200 bg-rose-50">
            <CardContent className="p-4 text-sm text-rose-800">
              <p className="font-medium">{error}</p>
              <p className="mt-1 text-rose-700">Can&apos;t find it? Message us on WhatsApp with your order details:</p>
              <Button asChild size="sm" className="mt-2 bg-emerald-600 hover:bg-emerald-700 text-white">
                <a href={`${whatsapp}?text=${encodeURIComponent('Assalamualaikum! I want to track my order.')}`} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="size-4" /> WhatsApp us
                </a>
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Results */}
        <AnimatePresence mode="wait">
          {orders && orders.length > 0 && (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="space-y-4"
            >
              <div className="text-sm text-muted-foreground">
                Found <strong className="text-foreground">{orders.length}</strong> order{orders.length === 1 ? '' : 's'}
              </div>
              {orders.map((o, i) => (
                <OrderCard key={o.id} order={o} whatsapp={whatsapp} index={i} />
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Sign-in nudge for guests */}
        {!customer?.phone && !orders && !loading && !error && (
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="p-5 flex items-start gap-3">
              <div className="size-10 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0"><User className="size-5" /></div>
              <div className="min-w-0 flex-1">
                <div className="font-medium">Sign in for one-tap tracking</div>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Create an account with just your phone + name. Your orders will load automatically next time — no need to type anything.
                </p>
                <Button asChild size="sm" className="mt-3">
                  <Link href="/account/login"><LogIn className="size-4" /> Sign in / Create account</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}

/* ------------------------------ Order card ------------------------------ */

function OrderCard({ order, whatsapp, index }: { order: TrackedOrder; whatsapp: string; index: number }) {
  const meta = STATUS_META[order.status] || STATUS_META.pending
  const Icon = meta.icon
  const currentIndex = TIMELINE.indexOf(order.status)
  const waMsg = `${whatsapp}?text=${encodeURIComponent(`Assalamualaikum! I want to confirm my order ${order.orderNumber} (status: ${order.status}).`)}`

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.05, 0.2) }}
    >
      <Card className="overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 flex-wrap p-4 border-b bg-muted/30">
          <div className="min-w-0">
            <div className="text-xs text-muted-foreground">Order</div>
            <div className="font-mono font-semibold text-lg">{order.orderNumber}</div>
            <div className="text-sm text-muted-foreground mt-0.5">
              Placed {formatShortDate(order.createdAt)} · Shipping to {order.city}
            </div>
            {order.trackingNumber && (
              <div className="text-xs text-muted-foreground mt-1">
                Courier: {order.courierSlug || 'TCS'} · Tracking: <span className="font-mono">{order.trackingNumber}</span>
              </div>
            )}
          </div>
          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md border text-sm font-medium ${meta.cls}`}>
            <Icon className="size-4" />
            {meta.label}
          </span>
        </div>

        <CardContent className="p-4 space-y-4">
          {/* Timeline */}
          {order.status !== 'cancelled' && (
            <div>
              <ol className="flex items-center justify-between gap-1">
                {TIMELINE.map((step, i) => {
                  const reached = i <= currentIndex
                  const StepIcon = STATUS_META[step].icon
                  return (
                    <li key={step} className="flex-1 flex items-center">
                      <div className="flex flex-col items-center gap-1 flex-1">
                        <div className={`size-9 rounded-full flex items-center justify-center border-2 ${reached ? 'bg-primary text-primary-foreground border-primary' : 'bg-muted text-muted-foreground border-border'}`}>
                          <StepIcon className="size-4" />
                        </div>
                        <span className={`text-xs ${reached ? 'font-medium text-foreground' : 'text-muted-foreground'}`}>
                          {STATUS_META[step].label}
                        </span>
                      </div>
                      {i < TIMELINE.length - 1 && (
                        <div className={`h-0.5 flex-1 -mt-5 ${i < currentIndex ? 'bg-primary' : 'bg-border'}`} aria-hidden />
                      )}
                    </li>
                  )
                })}
              </ol>
              {order.deliveryDays != null && order.status === 'delivered' && (
                <p className="text-xs text-emerald-700 text-center mt-2">
                  Delivered in {order.deliveryDays} day{order.deliveryDays === 1 ? '' : 's'} 🎉
                </p>
              )}
            </div>
          )}

          {/* Items */}
          <div>
            <h3 className="text-sm font-semibold mb-2">Items ({order.items.length})</h3>
            <ul className="space-y-2">
              {order.items.map((it, i) => (
                <li key={i} className="flex items-center gap-3 text-sm">
                  <div className="size-10 rounded-md overflow-hidden border bg-muted shrink-0">
                    {it.image && <img src={it.image} alt={it.name} className="h-full w-full object-cover" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">{it.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {it.qty} × {formatCurrency(it.price, 'Rs. ')} · {it.shopName}
                    </div>
                  </div>
                  <div className="font-medium tabular-nums shrink-0">{formatCurrency(it.price * it.qty, 'Rs. ')}</div>
                </li>
              ))}
            </ul>
            <Separator className="my-3" />
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="tabular-nums">{formatCurrency(order.subtotal, 'Rs. ')}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-sm text-emerald-700">
                <span>Discount</span>
                <span className="tabular-nums">-{formatCurrency(order.discountAmount, 'Rs. ')}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Shipping</span>
              <span className="tabular-nums">{order.shipping === 0 ? 'Free' : formatCurrency(order.shipping, 'Rs. ')}</span>
            </div>
            <div className="flex justify-between font-semibold pt-2 border-t mt-2">
              <span>Total</span>
              <span className="tabular-nums">{formatCurrency(order.total, 'Rs. ')}</span>
            </div>
            {order.paymentStatus && (
              <div className="flex items-center gap-1 mt-2 text-xs">
                <span className="text-muted-foreground">Payment:</span>
                <Badge variant={order.paymentStatus === 'received' ? 'default' : 'secondary'} className={order.paymentStatus === 'received' ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : ''}>
                  {order.paymentStatus}
                </Badge>
                {order.paymentMethod && <span className="text-muted-foreground">· {order.paymentMethod}</span>}
              </div>
            )}
          </div>

          {/* WhatsApp confirm */}
          <div className="rounded-lg border-2 border-emerald-300 bg-emerald-50 p-3 flex items-start gap-2">
            <MessageCircle className="size-4 text-emerald-700 mt-0.5 shrink-0" />
            <div className="flex-1">
              <p className="text-sm text-emerald-900">Need help with this order?</p>
              <Button asChild size="sm" className="mt-2 bg-emerald-600 hover:bg-emerald-700 text-white">
                <a href={waMsg} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="size-4" /> Message us <ChevronRight className="size-3" />
                </a>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}
