'use client'

import { useEffect, useState } from 'react'
import { Loader2, ShieldAlert, LogIn } from 'lucide-react'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { Button } from '@/components/ui/button'
import { Sidebar } from './sidebar'
import { Topbar } from './topbar'
import { Dashboard } from './dashboard'
import { ShopsManager } from './shops-manager'
import { ProductsManager } from './products-manager'
import { OrdersManager } from './orders-manager'
import { HeroManager } from './hero-manager'
import { SettingsManager } from './settings-manager'
import { PaymentManager } from './payment-manager'
import { SocialLinksManager } from './social-links-manager'
import { CustomPagesManager } from './custom-pages-manager'
import { InventoryManager } from './inventory-manager'
import { ShippingManager } from './shipping-manager'
import { UsersManager } from './users-manager'
import { DiscountManager } from './discount-manager'
import { ReviewsManager } from './reviews-manager'
import { ArticlesManager } from './articles-manager'
import { FlashDealsManager } from './flash-deals-manager'
import { TagsManager } from './tags-manager'
import { isSupabaseConfiguredSafe } from '@/lib/auth/supabase-helpers'

export type AdminSection =
  | 'dashboard'
  | 'shops'
  | 'products'
  | 'orders'
  | 'inventory'
  | 'shipping'
  | 'users'
  | 'discounts'
  | 'deals'
  | 'reviews'
  | 'articles'
  | 'hero'
  | 'tags'
  | 'payments'
  | 'pages'
  | 'social'
  | 'settings'

/**
 * Asif's Brothers Store admin control panel — mounted at /admin.
 *
 * Auth behavior:
 *  - No Supabase configured → open DEMO mode (local preview only).
 *  - Supabase configured    → the session is verified and only users with the
 *    `admin` role (or the configured admin email) may enter; everyone else
 *    gets a "sign in required" screen. The middleware (proxy.ts) enforces the
 *    same rule at the network level.
 */
export function AdminApp() {
  const [section, setSection] = useState<AdminSection>('dashboard')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  // 'checking' while we verify the session, 'open' when allowed, 'locked' otherwise.
  const [authState, setAuthState] = useState<'checking' | 'open' | 'locked'>('checking')

  useEffect(() => {
    let cancelled = false
    // Demo mode — no auth provider configured (local sandbox / preview).
    if (!isSupabaseConfiguredSafe()) {
      setAuthState('open')
      return
    }
    import('@/lib/auth/supabase-browser')
      .then(async ({ createBrowserClient }) => {
        const supabase = createBrowserClient()
        if (!supabase) {
          if (!cancelled) setAuthState('open')
          return
        }
        const { data } = await supabase.auth.getUser()
        if (cancelled) return
        const user = data.user
        const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL?.toLowerCase()
        const isAdmin =
          (user?.user_metadata as Record<string, unknown> | undefined)?.role === 'admin' ||
          (user?.email && adminEmail && user.email.toLowerCase() === adminEmail)
        setAuthState(user && isAdmin ? 'open' : 'locked')
      })
      .catch(() => {
        if (!cancelled) setAuthState('open')
      })
    return () => {
      cancelled = true
    }
  }, [])

  const navigate = (s: AdminSection) => {
    setSection(s)
    setMobileNavOpen(false)
  }

  if (authState === 'checking') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="size-8 animate-spin text-primary" />
          <p className="text-sm">Verifying admin session…</p>
        </div>
      </div>
    )
  }

  if (authState === 'locked') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <div className="w-full max-w-md rounded-xl border bg-card p-8 text-center shadow-sm">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <ShieldAlert className="size-7" />
          </div>
          <h1 className="mt-4 text-xl font-bold">Sign in required</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This admin area is protected. Sign in with an authorized staff account to continue.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Button asChild>
              <a href="/login">
                <LogIn className="size-4" />
                Go to admin login
              </a>
            </Button>
            <Button asChild variant="outline">
              <a href="/">Back to storefront</a>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop sidebar — fixed left column */}
      <div className="hidden md:flex">
        <Sidebar section={section} onNavigate={navigate} />
      </div>

      {/* Mobile sidebar — Sheet drawer */}
      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <Sidebar section={section} onNavigate={navigate} />
        </SheetContent>
      </Sheet>

      {/* Main app column */}
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar section={section} onMenuClick={() => setMobileNavOpen(true)} />
        <main className="flex-1 p-4 md:p-6">
          {section === 'dashboard' && <Dashboard onNavigate={setSection} />}
          {section === 'shops' && <ShopsManager />}
          {section === 'products' && <ProductsManager />}
          {section === 'orders' && <OrdersManager />}
          {section === 'inventory' && <InventoryManager />}
          {section === 'shipping' && <ShippingManager />}
          {section === 'users' && <UsersManager />}
          {section === 'discounts' && <DiscountManager />}
          {section === 'deals' && <FlashDealsManager />}
          {section === 'reviews' && <ReviewsManager />}
          {section === 'articles' && <ArticlesManager />}
          {section === 'hero' && <HeroManager />}
          {section === 'tags' && <TagsManager />}
          {section === 'payments' && <PaymentManager />}
          {section === 'pages' && <CustomPagesManager />}
          {section === 'social' && <SocialLinksManager />}
          {section === 'settings' && <SettingsManager />}
        </main>
      </div>
    </div>
  )
}
