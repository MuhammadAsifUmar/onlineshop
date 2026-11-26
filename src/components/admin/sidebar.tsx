'use client'

import {
  LayoutDashboard,
  Store,
  Package,
  ShoppingCart,
  ImagePlus,
  CreditCard,
  FileText,
  Share2,
  Settings as SettingsIcon,
  ExternalLink,
  Boxes,
  Truck,
  Users,
  Ticket,
  Zap,
  Star,
  Newspaper,
  Tags,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { StoreLogo } from '@/components/shared/store-logo'
import { useSettings } from '@/lib/queries'
import type { AdminSection } from './admin-app'

type NavItem = {
  id: AdminSection
  label: string
  icon: typeof LayoutDashboard
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'shops', label: 'Shops', icon: Store },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'orders', label: 'Orders', icon: ShoppingCart },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'shipping', label: 'Shipping', icon: Truck },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'discounts', label: 'Discounts', icon: Ticket },
  { id: 'deals', label: 'Flash Deals', icon: Zap },
  { id: 'reviews', label: 'Reviews', icon: Star },
  { id: 'articles', label: 'Blog', icon: Newspaper },
  { id: 'hero', label: 'Hero Banners', icon: ImagePlus },
  { id: 'tags', label: 'Tags & Badges', icon: Tags },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'pages', label: 'Pages', icon: FileText },
  { id: 'social', label: 'Social Links', icon: Share2 },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
]

/**
 * Sidebar — renders both as the fixed desktop left column AND inside the
 * mobile Sheet. Caller passes the active section + onNavigate handler.
 */
export function Sidebar({
  section,
  onNavigate,
}: {
  section: AdminSection
  onNavigate: (s: AdminSection) => void
}) {
  const { data: settings } = useSettings()
  const storeName = settings?.storeName || "Asif's Brothers"

  return (
    <aside className="w-60 h-screen sticky top-0 bg-sidebar text-sidebar-foreground border-r flex flex-col">
      {/* Brand — logo + name come from admin Settings (nothing hardcoded) */}
      <div className="h-16 flex items-center gap-2.5 px-5 border-b shrink-0">
        <StoreLogo className="size-9 rounded-lg" iconClassName="size-5" alt={`${storeName} logo`} />
        <div className="min-w-0">
          <div className="font-semibold leading-tight truncate">{storeName}</div>
          <div className="text-[11px] text-muted-foreground leading-tight">
            Admin Panel
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        <p className="px-2 pt-1 pb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          Manage
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = section === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                active
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          )
        })}
      </nav>

      {/* View store footer link */}
      <div className="p-3 border-t shrink-0">
        <a
          href="/"
          className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
        >
          <ExternalLink className="size-4 shrink-0" />
          View Store
        </a>
      </div>
    </aside>
  )
}
