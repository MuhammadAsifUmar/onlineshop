'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { Sheet, SheetContent } from '@/components/ui/sheet'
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
import { BrandsManager } from './brands-manager'
import { CitiesManager } from './cities-manager'
import { MyShopManager } from './myshop-manager'
import { ApprovalsManager } from './approvals-manager'
import { ContactInbox } from './contact-inbox'
import { AuditLogViewer } from './audit-log-viewer'
import { AnalyticsDashboard } from './analytics-dashboard'
import { PlatformSettingsManager } from './platform-settings-manager'
import { BackupManager } from './backup-manager'
import { AdminLoginCard } from './admin-login-card'
import { PendingApprovalScreen } from './pending-approval-screen'
import { useAuth } from '@/lib/queries'

export type AdminSection =
  | 'dashboard'
  | 'analytics'
  | 'platform'
  | 'backup'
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
  | 'brands'
  | 'cities'
  | 'myshop'
  | 'approvals'
  | 'inbox'
  | 'audit'

/**
 * Marketplace admin / seller control panel — mounted at /admin.
 *
 * Auth is credential-based (Prisma User table + httpOnly signed cookie) and
 * works in demo mode too. Three states:
 *   1. needsBootstrap (no users yet) → login card with a "register as super admin" banner.
 *   2. Not signed in (users exist)   → credential login card.
 *   3. Signed in                      → full admin (super_admin) or scoped seller admin (shop_admin).
 */
export function AdminApp() {
  const { data: auth, isLoading } = useAuth()
  const [section, setSection] = useState<AdminSection>('dashboard')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const user = auth?.user ?? null
  const needsBootstrap = !!auth?.needsBootstrap
  const isSeller = user?.role === 'shop_admin'

  // Clamp the active section to what the role is allowed to see. Sellers get a
  // restricted set; super admins never see the per-seller "My Shop" page. Done
  // at render-time (not in an effect) so no cascading re-render.
  const SELLER_ALLOWED: AdminSection[] = ['dashboard', 'products', 'orders', 'inventory', 'myshop']
  const effectiveSection: AdminSection = isSeller
    ? SELLER_ALLOWED.includes(section)
      ? section
      : 'dashboard'
    : section === 'myshop'
    ? 'dashboard'
    : section

  const navigate = (s: AdminSection) => {
    setSection(s)
    setMobileNavOpen(false)
  }

  if (isLoading || auth === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Loader2 className="size-8 animate-spin text-primary" />
          <p className="text-sm">Loading your dashboard…</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <AdminLoginCard needsBootstrap={needsBootstrap} />
  }

  // A signed-in seller who is NOT approved sees a status screen, not the panel.
  if (user.role === 'shop_admin' && user.status !== 'approved') {
    return <PendingApprovalScreen user={user} />
  }

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop sidebar — fixed left column */}
      <div className="hidden md:flex">
        <Sidebar section={effectiveSection} onNavigate={navigate} />
      </div>

      {/* Mobile sidebar — Sheet drawer */}
      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <Sidebar section={effectiveSection} onNavigate={navigate} />
        </SheetContent>
      </Sheet>

      {/* Main app column */}
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar section={effectiveSection} onMenuClick={() => setMobileNavOpen(true)} />
        <main className="flex-1 p-4 md:p-6">
          {effectiveSection === 'dashboard' && <Dashboard onNavigate={setSection} />}
          {effectiveSection === 'analytics' && <AnalyticsDashboard />}
          {effectiveSection === 'platform' && <PlatformSettingsManager />}
          {effectiveSection === 'backup' && <BackupManager />}
          {effectiveSection === 'shops' && <ShopsManager />}
          {effectiveSection === 'products' && <ProductsManager />}
          {effectiveSection === 'orders' && <OrdersManager />}
          {effectiveSection === 'inventory' && <InventoryManager />}
          {effectiveSection === 'brands' && <BrandsManager />}
          {effectiveSection === 'cities' && <CitiesManager />}
          {effectiveSection === 'shipping' && <ShippingManager />}
          {effectiveSection === 'users' && <UsersManager />}
          {effectiveSection === 'discounts' && <DiscountManager />}
          {effectiveSection === 'deals' && <FlashDealsManager />}
          {effectiveSection === 'reviews' && <ReviewsManager />}
          {effectiveSection === 'articles' && <ArticlesManager />}
          {effectiveSection === 'hero' && <HeroManager />}
          {effectiveSection === 'tags' && <TagsManager />}
          {effectiveSection === 'payments' && <PaymentManager />}
          {effectiveSection === 'pages' && <CustomPagesManager />}
          {effectiveSection === 'social' && <SocialLinksManager />}
          {effectiveSection === 'settings' && <SettingsManager />}
          {effectiveSection === 'myshop' && <MyShopManager />}
          {effectiveSection === 'approvals' && <ApprovalsManager />}
          {effectiveSection === 'inbox' && <ContactInbox />}
          {effectiveSection === 'audit' && <AuditLogViewer />}
        </main>
      </div>
    </div>
  )
}
