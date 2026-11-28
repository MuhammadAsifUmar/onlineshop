'use client'

import { useState } from 'react'
import { useSyncExternalStore } from 'react'
import Link from 'next/link'
import {
  Store, User, Package, LogOut, Loader2, Search, Truck, CircleDollarSign,
  Clock, CheckCircle2, XCircle, ShoppingBag,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { useCustomer } from '@/lib/customer-store'
import { useOrders } from '@/lib/queries'
import { formatCurrency, formatShortDate } from '@/lib/api'
import type { Order } from '@/lib/types'

/**
 * Customer account area (`/account`) — Amazon "My Orders"-style.
 * Profile + order history looked up by email (works in demo mode and with
 * Supabase). Sign-in happens at /account/login.
 */

const STATUS_META: Record<string, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' },
  processing: { label: 'Processing', className: 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300' },
  shipped: { label: 'Shipped', className: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300' },
  delivered: { label: 'Delivered', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300' },
  cancelled: { label: 'Cancelled', className: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' },
}

function OrderCard({ order }: { order: Order }) {
  const items: { name: string; qty: number; image: string }[] = (() => {
    try {
      return JSON.parse(order.itemsJson || '[]')
    } catch {
      return []
    }
  })()
  const status = STATUS_META[order.status] ?? { label: order.status, className: '' }
  const paymentReceived = order.paymentStatus === 'received'

  return (
    <Card>
      <CardContent className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-semibold">{order.orderNumber}</span>
            <Badge variant="secondary" className={status.className}>
              {status.label}
            </Badge>
            <Badge
              variant="secondary"
              className={
                paymentReceived
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                  : 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300'
              }
            >
              {paymentReceived ? 'Paid' : order.paymentStatus === 'refunded' ? 'Refunded' : 'Payment pending'}
            </Badge>
          </div>
          <span className="text-xs text-muted-foreground">{formatShortDate(order.createdAt)}</span>
        </div>

        <Separator className="my-3" />

        <div className="flex flex-wrap items-center gap-3">
          {items.slice(0, 4).map((it, i) => (
            <div
              key={i}
              className="size-12 shrink-0 overflow-hidden rounded-md border bg-muted"
              title={it.name}
            >
              {it.image ? (
                <img src={it.image} alt={it.name} loading="lazy" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                  <Package className="size-4" />
                </div>
              )}
            </div>
          ))}
          {items.length > 4 && (
            <span className="text-xs text-muted-foreground">+{items.length - 4} more</span>
          )}
          <div className="ml-auto flex items-center gap-4 text-sm">
            <span className="text-muted-foreground">
              {items.reduce((n, it) => n + it.qty, 0)} item(s)
            </span>
            <span className="font-bold">{formatCurrency(order.total, 'Rs. ')}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

const emptySubscribe = () => () => {}

export default function AccountPage() {
  const profile = useCustomer((s) => s.profile)
  const signOut = useCustomer((s) => s.signOut)
  // Client-only gate: false during SSR, true on the client — no effect needed.
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )
  const [lookup, setLookup] = useState('')

  // Orders are looked up by email (API search matches customerEmail).
  const email = profile?.email?.trim() ?? ''
  const { data: orders, isLoading } = useOrders(email ? { search: email } : undefined)

  // Client-side exact-match filter (API search is a "contains" match).
  const myOrders = (orders ?? []).filter((o) => o.customerEmail?.toLowerCase() === email.toLowerCase())
  const deliveredCount = myOrders.filter((o) => o.status === 'delivered').length
  const totalSpent = myOrders
    .filter((o) => o.paymentStatus === 'received')
    .reduce((sum, o) => sum + o.total, 0)

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="size-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  // Not signed in → prompt
  if (!mounted || !email) {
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
            <Link href="/" className="text-sm text-muted-foreground hover:text-foreground">
              ← Back to store
            </Link>
          </div>
        </header>
        <main className="flex flex-1 items-center justify-center p-4">
          <Card className="w-full max-w-md">
            <CardHeader className="text-center">
              <div className="mx-auto mb-2 flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
                <User className="size-7" />
              </div>
              <CardTitle>Sign in to see your orders</CardTitle>
              <CardDescription>
                Track orders, checkout faster, and keep your wishlist synced.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Button asChild>
                <Link href="/account/login">Sign in / Create account</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/pages/track-order">Track an order without signing in</Link>
              </Button>
            </CardContent>
          </Card>
        </main>
        <footer className="mt-auto border-t">
          <div className="mx-auto max-w-4xl px-4 py-4 text-center text-xs text-muted-foreground sm:px-6">
            © {new Date().getFullYear()} Asif&apos;s Brothers Store
          </div>
        </footer>
      </div>
    )
  }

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
              <Link href="/">
                <ShoppingBag className="size-4" />
                <span className="hidden sm:inline">Continue shopping</span>
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={() => {
                signOut()
                window.location.href = '/'
              }}
            >
              <LogOut className="size-4" />
              Sign out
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
            <p className="text-sm text-muted-foreground">{profile?.email}</p>
            {profile?.phone && (
              <p className="text-xs text-muted-foreground">{profile?.phone}</p>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Package className="size-3.5" /> Orders
              </div>
              <div className="mt-1 text-2xl font-bold">{myOrders.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <CheckCircle2 className="size-3.5" /> Delivered
              </div>
              <div className="mt-1 text-2xl font-bold">{deliveredCount}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Clock className="size-3.5" /> In progress
              </div>
              <div className="mt-1 text-2xl font-bold">
                {myOrders.filter((o) => ['pending', 'processing', 'shipped'].includes(o.status)).length}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <CircleDollarSign className="size-3.5" /> Paid total
              </div>
              <div className="mt-1 text-2xl font-bold">{formatCurrency(totalSpent, 'Rs. ')}</div>
            </CardContent>
          </Card>
        </div>

        {/* Order history */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <Truck className="size-5 text-primary" />
            Order history
          </h2>
          {/* Allow looking up another email (e.g. a family member's orders) */}
          <div className="flex w-full max-w-xs items-center gap-2">
            <label htmlFor="lookup-email" className="sr-only">
              Look up orders by email
            </label>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="lookup-email"
                type="email"
                placeholder="Look up by email…"
                value={lookup}
                onChange={(e) => setLookup(e.target.value)}
                className="h-8 pl-8 text-xs"
              />
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full" />
            ))}
          </div>
        ) : myOrders.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-muted">
                <Package className="size-6 text-muted-foreground" />
              </div>
              <div>
                <h3 className="font-medium">No orders yet</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  When you place an order it will appear here.
                </p>
              </div>
              <Button asChild variant="outline">
                <Link href="/">Start shopping</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {myOrders
              .filter((o) =>
                lookup.trim()
                  ? o.customerEmail?.toLowerCase().includes(lookup.trim().toLowerCase())
                  : true
              )
              .map((o) => (
                <OrderCard key={o.id} order={o} />
              ))}
          </div>
        )}
      </main>

      <footer className="mt-auto border-t">
        <div className="mx-auto max-w-4xl px-4 py-4 text-center text-xs text-muted-foreground sm:px-6">
          © {new Date().getFullYear()} Asif&apos;s Brothers Store
        </div>
      </footer>
    </div>
  )
}
