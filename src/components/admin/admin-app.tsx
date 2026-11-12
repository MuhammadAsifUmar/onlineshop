'use client'

import { useState } from 'react'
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

export type AdminSection =
  | 'dashboard'
  | 'shops'
  | 'products'
  | 'orders'
  | 'inventory'
  | 'shipping'
  | 'users'
  | 'discounts'
  | 'reviews'
  | 'articles'
  | 'hero'
  | 'payments'
  | 'pages'
  | 'social'
  | 'settings'

/**
 * Asif's Brothers Store admin control panel.
 * Self-contained client component tree. Mount with <AdminApp /> in page.tsx.
 */
export function AdminApp() {
  const [section, setSection] = useState<AdminSection>('dashboard')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const navigate = (s: AdminSection) => {
    setSection(s)
    setMobileNavOpen(false)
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
          {section === 'reviews' && <ReviewsManager />}
          {section === 'articles' && <ArticlesManager />}
          {section === 'hero' && <HeroManager />}
          {section === 'payments' && <PaymentManager />}
          {section === 'pages' && <CustomPagesManager />}
          {section === 'social' && <SocialLinksManager />}
          {section === 'settings' && <SettingsManager />}
        </main>
      </div>
    </div>
  )
}
