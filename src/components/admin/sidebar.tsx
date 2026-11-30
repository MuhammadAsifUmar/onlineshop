'use client'

import {
  LayoutDashboard,
  BarChart3,
  Shield,
  Database,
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
  Building2,
  MapPin,
  LogOut,
  Crown,
  ShieldCheck,
  UserCheck,
  Inbox,
  History,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { StoreLogo } from '@/components/shared/store-logo'
import { useSettings, useLogout } from '@/lib/queries'
import { useAuthStore } from '@/lib/auth-store'
import type { AdminSection } from './admin-app'
import { toast } from 'sonner'

type NavItem = {
  id: AdminSection
  label: string
  icon: typeof LayoutDashboard
}

// Sections a seller (shop_admin) is allowed to see. Everything else is
// platform-owner-only. The dashboard, their products, their orders, their
// inventory, and a "My Shop" editor to customise their storefront.
const SELLER_SECTIONS: AdminSection[] = [
  'dashboard',
  'products',
  'orders',
  'inventory',
  'myshop',
]

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'platform', label: 'Platform Control', icon: Shield },
  { id: 'backup', label: 'Backup & Restore', icon: Database },
  { id: 'approvals', label: 'Seller Approvals', icon: UserCheck },
  { id: 'inbox', label: 'Contact Inbox', icon: Inbox },
  { id: 'shops', label: 'Shops', icon: Store },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'orders', label: 'Orders', icon: ShoppingCart },
  { id: 'inventory', label: 'Inventory', icon: Boxes },
  { id: 'brands', label: 'Brands', icon: Building2 },
  { id: 'cities', label: 'Cities & Areas', icon: MapPin },
  { id: 'shipping', label: 'Shipping', icon: Truck },
  { id: 'users', label: 'Users & Sellers', icon: Users },
  { id: 'discounts', label: 'Discounts', icon: Ticket },
  { id: 'deals', label: 'Flash Deals', icon: Zap },
  { id: 'reviews', label: 'Reviews', icon: Star },
  { id: 'articles', label: 'Blog', icon: Newspaper },
  { id: 'hero', label: 'Hero Banners', icon: ImagePlus },
  { id: 'tags', label: 'Tags & Badges', icon: Tags },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'pages', label: 'Pages', icon: FileText },
  { id: 'social', label: 'Social Links', icon: Share2 },
  { id: 'audit', label: 'Audit Log', icon: History },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
  { id: 'myshop', label: 'My Shop', icon: Store },
]

/**
 * Sidebar — renders both as the fixed desktop left column AND inside the
 * mobile Sheet. Filters sections by the signed-in user's role so a seller
 * only ever sees their own tools.
 */
export function Sidebar({
  section,
  onNavigate,
}: {
  section: AdminSection
  onNavigate: (s: AdminSection) => void
}) {
  const { data: settings } = useSettings()
  const storeName = settings?.storeName || 'Marketplace'
  const authUser = useAuthStore((s) => s.user)
  const logout = useLogout()
  const isSeller = authUser?.role === 'shop_admin'

  const items = NAV_ITEMS.filter((it) =>
    isSeller ? SELLER_SECTIONS.includes(it.id) : it.id !== 'myshop'
  )

  const handleLogout = async () => {
    await logout.mutateAsync()
    toast.success('Signed out')
    window.location.href = '/'
  }

  return (
    <aside className="w-60 h-screen sticky top-0 bg-sidebar text-sidebar-foreground border-r flex flex-col">
      {/* Brand — logo + name come from admin Settings (nothing hardcoded) */}
      <div className="h-16 flex items-center gap-2.5 px-5 border-b shrink-0">
        <StoreLogo className="size-9 rounded-lg" iconClassName="size-5" alt={`${storeName} logo`} />
        <div className="min-w-0">
          <div className="font-semibold leading-tight truncate">{storeName}</div>
          <div className="text-[11px] text-muted-foreground leading-tight">
            {isSeller ? 'Seller Panel' : 'Admin Panel'}
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        <p className="px-2 pt-1 pb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
          {isSeller ? 'Your store' : 'Manage'}
        </p>
        {items.map((item) => {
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

      {/* Signed-in user + actions */}
      {authUser && (
        <div className="border-t p-3 space-y-2 shrink-0">
          <div className="flex items-center gap-2 px-2 text-xs">
            <div className="flex size-7 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold">
              {authUser.name.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{authUser.name}</div>
              <div className="flex items-center gap-1 text-muted-foreground">
                {authUser.role === 'super_admin' ? (
                  <><Crown className="size-3" /> Super admin</>
                ) : (
                  <><ShieldCheck className="size-3" /> Seller</>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
          >
            <LogOut className="size-4 shrink-0" />
            Sign out
          </button>
        </div>
      )}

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
