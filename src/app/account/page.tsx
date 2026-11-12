'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { User, Package, Loader2, LogOut, Store, Mail, Phone, MapPin, Save, CheckCircle2, Clock, Truck, XCircle } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { useCustomer } from '@/lib/customer-store'
import { useOrders } from '@/lib/queries'
import { formatCurrency, formatShortDate } from '@/lib/api'

const STATUS_META: Record<string, { label: string; icon: typeof Package; cls: string }> = {
  pending: { label: 'Pending', icon: Clock, cls: 'bg-amber-100 text-amber-900 border-amber-200' },
  processing: { label: 'Processing', icon: Package, cls: 'bg-teal-100 text-teal-900 border-teal-200' },
  shipped: { label: 'Shipped', icon: Truck, cls: 'bg-violet-100 text-violet-900 border-violet-200' },
  delivered: { label: 'Delivered', icon: CheckCircle2, cls: 'bg-emerald-100 text-emerald-900 border-emerald-200' },
  cancelled: { label: 'Cancelled', icon: XCircle, cls: 'bg-rose-100 text-rose-900 border-rose-200' },
}

export default function CustomerAccountPage() {
  const router = useRouter()
  const profile = useCustomer((s) => s.profile)
  const updateProfile = useCustomer((s) => s.updateProfile)
  const signOut = useCustomer((s) => s.signOut)

  // If not signed in, show a redirect screen. We render this synchronously
  // (no useEffect + setState) so there's no lint error and no flash.
  if (!profile?.email) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4 gap-4">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
        <p className="text-sm text-muted-foreground">Redirecting to sign in…</p>
        <RedirectToLogin />
      </div>
    )
  }

  return <AccountContent
    profile={profile}
    updateProfile={updateProfile}
    signOut={signOut}
    router={router}
  />
}

// Imperative redirect via an effect (navigating in an effect is allowed;
// only setState in effect triggers the lint rule). Mounted only when profile is missing.
function RedirectToLogin() {
  const router = useRouter()
  useEffect(() => {
    router.replace('/account/login')
  }, [router])
  return null
}

function AccountContent({
  profile,
  updateProfile,
  signOut,
  router,
}: {
  profile: NonNullable<ReturnType<typeof useCustomer.getState>['profile']>
  updateProfile: (u: any) => void
  signOut: () => void
  router: ReturnType<typeof useRouter>
}) {
  const [editing, setEditing] = useState(false)
  // Form state is derived from profile; on edit, the form tracks its own draft.
  // When not editing, we show profile values directly. Keyed edit form resets when entering edit mode.
  const [form, setForm] = useState({
    name: profile.name || '',
    email: profile.email || '',
    phone: profile.phone || '',
    address: profile.address || '',
    city: profile.city || '',
    zip: profile.zip || '',
  })

  // Look up the customer's past orders by email.
  // The /api/orders endpoint supports ?search= which matches customerEmail.
  const { data: orders, isLoading } = useOrders(
    profile.email ? { search: profile.email } : undefined
  )

  const handleSaveProfile = () => {
    if (!form.name.trim() || !form.email.trim()) {
      toast.error('Name and email are required')
      return
    }
    updateProfile(form)
    toast.success('Profile saved — checkout will be faster next time')
    setEditing(false)
  }

  const handleSignOut = () => {
    signOut()
    toast.success('Signed out')
    router.push('/')
  }

  const customerOrders = orders ?? []

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Minimal header */}
      <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <a href="/" className="flex items-center gap-2 text-left">
            <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-sm">
              <Store className="size-5" />
            </span>
            <span className="text-lg font-bold tracking-tight">Asif&apos;s Brothers Store</span>
          </a>
          <a href="/" className="text-sm font-medium text-muted-foreground hover:text-foreground">
            ← Back to store
          </a>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {/* Greeting */}
        <div className="flex items-start justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Hello, {profile.name.split(' ')[0]} 👋
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {customerOrders.length === 0
                ? 'Welcome! Your order history will appear here once you place your first order.'
                : `You have ${customerOrders.length} order${customerOrders.length === 1 ? '' : 's'} in your history.`}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={handleSignOut}>
            <LogOut className="size-4" />
            Sign out
          </Button>
        </div>

        <div className="grid gap-6">
          {/* Profile card */}
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  <User className="size-4" /> My profile
                </CardTitle>
                <CardDescription className="mt-1">
                  We&apos;ll auto-fill this at checkout so you can place orders in seconds.
                </CardDescription>
              </div>
              {!editing && (
                <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>
                  Edit
                </Button>
              )}
            </CardHeader>
            <CardContent className="space-y-4">
              {editing ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="p-name">Name *</Label>
                      <Input id="p-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="p-email">Email *</Label>
                      <Input id="p-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} disabled />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="p-phone">Phone</Label>
                      <Input id="p-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+92 300 1234567" />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="p-address">Street address</Label>
                      <Input id="p-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="123 Main St" />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="p-city">City</Label>
                      <Input id="p-city" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Karachi" />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="p-zip">ZIP / Postal code</Label>
                      <Input id="p-zip" value={form.zip} onChange={(e) => setForm({ ...form, zip: e.target.value })} placeholder="74000" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setEditing(false)}>Cancel</Button>
                    <Button size="sm" onClick={handleSaveProfile}>
                      <Save className="size-4" /> Save profile
                    </Button>
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                  <div className="flex items-start gap-2">
                    <Mail className="size-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs text-muted-foreground">Email</div>
                      <div className="font-medium">{profile.email}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Phone className="size-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs text-muted-foreground">Phone</div>
                      <div className="font-medium">{profile.phone || '—'}</div>
                    </div>
                  </div>
                  <div className="flex items-start gap-2 sm:col-span-2">
                    <MapPin className="size-4 text-muted-foreground mt-0.5 shrink-0" />
                    <div>
                      <div className="text-xs text-muted-foreground">Address</div>
                      <div className="font-medium">
                        {profile.address ? (
                          <>
                            {profile.address}
                            {profile.city && `, ${profile.city}`}
                            {profile.zip && ` · ${profile.zip}`}
                          </>
                        ) : (
                          <span className="text-muted-foreground italic">Add your address for faster checkout</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Order history */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Package className="size-4" /> Order history
              </CardTitle>
              <CardDescription>
                All orders placed with <span className="font-medium text-foreground">{profile.email}</span>
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-16 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              ) : customerOrders.length === 0 ? (
                <div className="text-center py-10">
                  <div className="size-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center mx-auto mb-3">
                    <Package className="size-6" />
                  </div>
                  <div className="font-medium">No orders yet</div>
                  <p className="text-sm text-muted-foreground mt-1">
                    Your orders will appear here. Make sure you use the same email at checkout.
                  </p>
                  <Button asChild className="mt-4">
                    <a href="/">Start shopping</a>
                  </Button>
                </div>
              ) : (
                <ul className="space-y-3">
                  {customerOrders.map((o) => {
                    const status = STATUS_META[o.status] || STATUS_META.pending
                    const StatusIcon = status.icon
                    let items: any[] = []
                    try { items = JSON.parse(o.itemsJson || '[]') } catch { items = [] }
                    return (
                      <li key={o.id} className="rounded-lg border p-3">
                        <div className="flex items-start justify-between gap-2 flex-wrap">
                          <div>
                            <div className="font-mono font-semibold text-sm">{o.orderNumber}</div>
                            <div className="text-xs text-muted-foreground">{formatShortDate(o.createdAt)}</div>
                          </div>
                          <Badge className={status.cls}>
                            <StatusIcon className="size-3 mr-1" />
                            {status.label}
                          </Badge>
                        </div>
                        <Separator className="my-2" />
                        <div className="flex items-center gap-2 text-sm">
                          <div className="flex -space-x-2">
                            {items.slice(0, 3).map((it, i) => (
                              <div key={i} className="size-8 rounded-md overflow-hidden border bg-muted shrink-0">
                                {it.image && <img src={it.image} alt="" className="h-full w-full object-cover" />}
                              </div>
                            ))}
                            {items.length > 3 && (
                              <div className="size-8 rounded-md border bg-muted flex items-center justify-center text-xs font-medium shrink-0">
                                +{items.length - 3}
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs text-muted-foreground truncate">
                              {items.length} item{items.length === 1 ? '' : 's'}
                            </div>
                          </div>
                          <div className="font-semibold tabular-nums">
                            {formatCurrency(o.total, 'Rs. ')}
                          </div>
                        </div>
                        <div className="mt-2 flex items-center gap-2 text-xs">
                          <a href="/pages/track-order" className="text-primary hover:underline">
                            Track this order →
                          </a>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      <footer className="mt-auto border-t bg-card">
        <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} Asif&apos;s Brothers Store. All rights reserved.
        </div>
      </footer>
    </div>
  )
}
