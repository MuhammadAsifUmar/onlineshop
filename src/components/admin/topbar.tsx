'use client'

import { Menu, ExternalLink, LogOut, User, Crown, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LocaleSwitcher } from '@/components/shared/locale-switcher'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { toast } from 'sonner'
import { useLogout } from '@/lib/queries'
import { useAuthStore } from '@/lib/auth-store'
import { NotificationBell } from '@/components/shared/notification-bell'
import type { AdminSection } from './admin-app'

const TITLES: Record<AdminSection, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Overview of your marketplace' },
  shops: { title: 'Shops', subtitle: 'Manage your shops and their branding' },
  products: { title: 'Products', subtitle: 'Manage products across all shops' },
  orders: { title: 'Orders', subtitle: 'Track and fulfill customer orders' },
  inventory: { title: 'Inventory', subtitle: 'Stock levels and low-stock alerts' },
  shipping: { title: 'Shipping', subtitle: 'Couriers, tracking, and rates' },
  users: { title: 'Users & Sellers', subtitle: 'Manage accounts and access control' },
  discounts: { title: 'Discounts', subtitle: 'Coupon codes and promotions' },
  deals: { title: 'Flash Deals', subtitle: 'Lightning deals with countdown timers' },
  reviews: { title: 'Reviews', subtitle: 'Moderate customer product reviews' },
  articles: { title: 'Blog', subtitle: 'Write articles for SEO + content marketing' },
  hero: { title: 'Hero Banners', subtitle: 'Manage storefront hero slides' },
  tags: { title: 'Tags & Badges', subtitle: 'Storefront labels — Free Delivery, COD, and more' },
  payments: { title: 'Payments', subtitle: 'Configure payment methods and credentials' },
  pages: { title: 'Pages', subtitle: 'Create and manage storefront pages' },
  social: { title: 'Social Links', subtitle: 'Manage social media links in the footer' },
  settings: { title: 'Settings', subtitle: 'Site-wide configuration' },
  brands: { title: 'Brands', subtitle: 'Product brands for filters and listings' },
  cities: { title: 'Cities & Areas', subtitle: 'Locations powering "near you" + area filters' },
  myshop: { title: 'My Shop', subtitle: 'Customize your storefront, logo and banner' },
  analytics: { title: 'Analytics', subtitle: 'Visitor locations, sales forecast, delivery performance + insights' },
  platform: { title: 'Platform Control', subtitle: 'Maintenance mode, registrations, commission, announcement bar — system-wide' },
  backup: { title: 'Backup & Restore', subtitle: 'Export/import the full database — safe updates without losing data' },
  approvals: { title: 'Seller Approvals', subtitle: 'Review and approve pending seller applications' },
  inbox: { title: 'Contact Inbox', subtitle: 'Messages from prospective sellers + visitors' },
  audit: { title: 'Audit Log', subtitle: 'Security trail of every privileged action' },
}

export function Topbar({
  section,
  onMenuClick,
}: {
  section: AdminSection
  onMenuClick: () => void
}) {
  const meta = TITLES[section]
  const authUser = useAuthStore((s) => s.user)
  const logout = useLogout()
  const isSeller = authUser?.role === 'shop_admin'

  // For sellers, personalize the subtitle (their shop, not the whole marketplace).
  const subtitle = isSeller && section === 'dashboard'
    ? 'Overview of your shop'
    : meta.subtitle

  const handleLogout = async () => {
    await logout.mutateAsync()
    toast.success('Signed out')
    window.location.href = '/'
  }

  return (
    <header className="h-16 border-b bg-background flex items-center gap-3 px-4 md:px-6 sticky top-0 z-10">
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        onClick={onMenuClick}
        aria-label="Open navigation menu"
      >
        <Menu className="size-5" />
      </Button>
      <div className="flex-1 min-w-0">
        <h1 className="font-semibold text-lg leading-tight truncate">{meta.title}</h1>
        <p className="text-xs text-muted-foreground truncate">{subtitle}</p>
      </div>

      <LocaleSwitcher compact />

      {/* Notification bell */}
      <NotificationBell compact />

      <Button asChild variant="outline" size="sm">
        <a href="/" aria-label="Open the storefront in a new tab">
          <ExternalLink className="size-4" />
          <span className="hidden sm:inline">View Store</span>
        </a>
      </Button>

      {/* Account / logout */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Account menu">
            <User className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium truncate">
                {authUser ? authUser.name : 'Guest'}
              </span>
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                {authUser?.role === 'super_admin' ? (
                  <><Crown className="size-3" /> Super admin</>
                ) : authUser?.role === 'shop_admin' ? (
                  <><ShieldCheck className="size-3" /> Seller</>
                ) : (
                  'Not signed in'
                )}
              </span>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {authUser && (
            <DropdownMenuItem onSelect={handleLogout} className="text-destructive focus:text-destructive">
              <LogOut className="size-4" />
              Sign out
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
