'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Store, User, Package, LogOut, Loader2, Truck, ShoppingBag, Phone, Mail,
  Clock, CheckCircle2, XCircle, MapPin, Search,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { useCustomer } from '@/lib/customer-store'
import { formatCurrency, formatShortDate } from '@/lib/api'

/**
 * Customer account area (`/account`) — phone-first.
 * Shows the signed-in customer's profile + all their orders (looked up by phone
 * OR email via the public /api/orders/by-customer endpoint). No admin auth
 * needed — it's the customer's own orders, matched by their phone number.
 */

const STATUS_META: Record<string, { label: string; className: string; icon: typeof Package }> = {
  pending: { label: 'Pending', className: 'bg-amber-100 text-amber-700', icon: Clock },
  processing: { label: 'Processing', className: 'bg-sky-100 text-sky-700', icon: Package },
  shipped: { label: 'Shipped', className: 'bg-violet-100 text-violet-700', icon: Truck },
  delivered: { label: 'Delivered', className: 'bg-emerald-100 text-emerald-700', icon: CheckCircle2 },
  cancelled: { label: 'Cancelled', className: 'bg-rose-100 text-rose-700', icon: XCircle },
}

type OrderLite = {
  id: string
  orderNumber: string
  status: string
  total: number
  subtotal: number
  shipping: number
  discountAmount: number
  createdAt: string
  city: string
  items: { name: string; qty: number; image: string; shopName: string; price: number }[]
  paymentStatus: string
}

export default function AccountPage() {
  const router = useRouter()
  const profile = useCustomer((s) => s.profile)
  const signOut = useCustomer((s) => s.signOut)
  const [mounted, setMounted] = useState(false)
  const [orders, setOrders] = useState<OrderLite[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), [])

  // Auto-load the customer's orders by phone (or email) when they're signed in.
  // This is a one-time fetch on mount/when the phone changes — setState in the
  // effect is the standard data-loading pattern here.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!mounted || !profile?.phone) return
    setLoading(true)
    setError(null)
    let cancelled = false
    const qs = new URLSearchParams()
    qs.set('phone', profile.phone)
    if (profile.email) qs.set('email', profile.email)
    fetch(`/api/orders/by-customer?${qs.toString()}`)
      .then(async (r) => {
        if (!r.ok) {
          const d = await r.json().catch(() => ({}))
          throw new Error(d.error || 'No orders found')
        }
        return r.json()
      })
      .then((data) => { if (!cancelled) setOrders(Array.isArray(data) ? data : [data]) })
      .catch((e) => { if (!cancelled) setError(e.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [mounted, profile?.phone])
  /* eslint-enable react-hooks/set-state-in-effect */

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="size-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  // Not signed in → prompt
  if (!profile?.phone) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <header className="border-b">
          <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
            <Link href="/" className="flex items-center gap-2">
              <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <Store className="size-5" />
              </span>
              <span className="font-bold tracking-tight">My Account</span>
            </Link>
            <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">← Back to store</Link>
          </div>
        </header>
        <main className="flex flex-1 items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <div className="mx-auto mb-2 flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
                <User className="size-7" />
              </div>
              <CardTitle>Sign in to see your orders</CardTitle>
              <CardDescription>Track orders, checkout faster, and see your order history.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Button asChild><Link href="/account/login">Sign in / Create account</Link></Button>
              <Button asChild variant="outline"><Link href="/track">Track an order without signing in</Link></Button>
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

  const deliveredCount = orders?.filter((o) => o.status === 'delivered').length ?? 0
  const totalSpent = orders?.filter((o) => o.paymentStatus === 'received').reduce((s, o) => s + o.total, 0) ?? 0

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Store className="size-5" />
            </span>
            <span className="font-bold tracking-tight">My Account</span>
          </Link>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/"><ShoppingBag className="size-4" /><span className="hidden sm:inline">Continue shopping</span></Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={() => { signOut(); window.location.href = '/' }}
            >
              <LogOut className="size-4" />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
        {/* Profile summary */}
        <div className="mb-6 flex flex-wrap items-center gap-4">
          <div className="flex size-16 items-center justify-center rounded-full bg-primary/15 text-xl font-bold text-primary">
            {profile?.name?.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight">{profile?.name}</h1>
            <p className="text-sm text-muted-foreground flex items-center gap-1.5">
              <Phone className="size-3.5" /> {profile?.phone}
            </p>
            {profile?.email && (
              <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                <Mail className="size-3.5" /> {profile?.email}
              </p>
            )}
            {profile?.address && (
              <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                <MapPin className="size-3.5" /> {profile.address}, {profile.city}
              </p>
            )}
          </div>
          <Button asChild variant="outline" size="sm" className="ml-auto">
            <Link href="/track"><Truck className="size-4" /> Track orders</Link>
          </Button>
        </div>

        {/* Stats */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Card className="py-0"><CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Orders</div>
            <div className="text-2xl font-bold">{orders?.length ?? 0}</div>
          </CardContent></Card>
          <Card className="py-0"><CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Delivered</div>
            <div className="text-2xl font-bold">{deliveredCount}</div>
          </CardContent></Card>
          <Card className="py-0 col-span-2 sm:col-span-1"><CardContent className="p-4">
            <div className="text-xs text-muted-foreground">Total spent</div>
            <div className="text-2xl font-bold">{formatCurrency(totalSpent, 'Rs. ')}</div>
          </CardContent></Card>
        </div>

        {/* Orders */}
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Your orders</h2>
          <Button asChild variant="ghost" size="sm"><Link href="/track">Track by number →</Link></Button>
        </div>

        {loading && (
          <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
        )}

        {error && !loading && (
          <Card className="py-0"><CardContent className="p-8 text-center">
            <Package className="size-10 mx-auto text-muted-foreground" />
            <p className="mt-2 text-sm text-muted-foreground">No orders found yet.</p>
            <Button asChild className="mt-3"><Link href="/">Start shopping</Link></Button>
          </CardContent></Card>
        )}

        {orders && orders.length > 0 && !loading && (
          <div className="space-y-3">
            {orders.map((o) => <OrderRow key={o.id} order={o} />)}
          </div>
        )}

        {orders && orders.length === 0 && !loading && !error && (
          <Card className="py-0"><CardContent className="p-8 text-center">
            <Package className="size-10 mx-auto text-muted-foreground" />
            <p className="mt-2 text-sm text-muted-foreground">No orders yet.</p>
            <Button asChild className="mt-3"><Link href="/">Start shopping</Link></Button>
          </CardContent></Card>
        )}
      </main>

      <footer className="mt-auto border-t">
        <div className="mx-auto max-w-4xl px-4 py-4 text-center text-xs text-muted-foreground sm:px-6">
          © {new Date().getFullYear()} Marketplace
        </div>
      </footer>
    </div>
  )
}

function OrderRow({ order }: { order: OrderLite }) {
  const status = STATUS_META[order.status] ?? { label: order.status, className: '', icon: Package }
  const StatusIcon = status.icon
  const firstImage = order.items[0]?.image
  return (
    <Card className="py-0">
      <CardContent className="p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-12 rounded-md overflow-hidden border bg-muted shrink-0">
              {firstImage && <img src={firstImage} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="min-w-0">
              <div className="font-mono text-sm font-semibold">{order.orderNumber}</div>
              <div className="text-xs text-muted-foreground">{formatShortDate(order.createdAt)} · {order.city}</div>
              <div className="text-xs text-muted-foreground truncate">
                {order.items.length} item{order.items.length === 1 ? '' : 's'}: {order.items.slice(0, 2).map((i) => i.name).join(', ')}{order.items.length > 2 ? '…' : ''}
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <Badge className={status.className}><StatusIcon className="size-3 mr-1" />{status.label}</Badge>
            <div className="font-semibold tabular-nums">{formatCurrency(order.total, 'Rs. ')}</div>
            <Button asChild variant="ghost" size="sm" className="h-7 text-xs">
              <Link href={`/track?order=${encodeURIComponent(order.orderNumber)}`}><Search className="size-3" /> Track</Link>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
