'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Menu, ExternalLink, LogOut, User } from 'lucide-react'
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
import { isSupabaseConfiguredSafe } from '@/lib/auth/supabase-helpers'
import type { AdminSection } from './admin-app'

const TITLES: Record<AdminSection, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Overview of your marketplace' },
  shops: { title: 'Shops', subtitle: 'Manage your shops and their branding' },
  products: { title: 'Products', subtitle: 'Manage products across all shops' },
  orders: { title: 'Orders', subtitle: 'Track and fulfill customer orders' },
  inventory: { title: 'Inventory', subtitle: 'Stock levels and low-stock alerts' },
  shipping: { title: 'Shipping', subtitle: 'Couriers, tracking, and rates' },
  users: { title: 'Users', subtitle: 'Admin users and access control' },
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
}

export function Topbar({
  section,
  onMenuClick,
}: {
  section: AdminSection
  onMenuClick: () => void
}) {
  const meta = TITLES[section]
  const router = useRouter()
  const [configured, setConfigured] = useState<boolean | null>(null)
  const [userEmail, setUserEmail] = useState<string | null>(null)

  useEffect(() => {
    setConfigured(isSupabaseConfiguredSafe())
    // If configured, check who's logged in (for the "Signed in as" label).
    if (isSupabaseConfiguredSafe()) {
      import('@/lib/auth/supabase-browser').then(({ createBrowserClient }) => {
        const supabase = createBrowserClient()
        if (!supabase) return
        supabase.auth.getUser().then(({ data }) => {
          setUserEmail(data.user?.email ?? null)
        })
      })
    }
  }, [])

  const handleLogout = async () => {
    const { createBrowserClient } = await import('@/lib/auth/supabase-browser')
    const supabase = createBrowserClient()
    if (!supabase) {
      // Demo mode — just go to storefront.
      router.push('/')
      return
    }
    await supabase.auth.signOut()
    toast.success('Signed out')
    router.push('/')
    router.refresh()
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
        <p className="text-xs text-muted-foreground truncate">{meta.subtitle}</p>
      </div>

      <LocaleSwitcher compact />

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
              <span className="text-sm font-medium">
                {configured ? (userEmail ?? 'Loading…') : 'Demo mode'}
              </span>
              <span className="text-xs text-muted-foreground">
                {configured ? 'Signed in' : 'No auth configured'}
              </span>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={handleLogout} className="text-destructive focus:text-destructive">
            <LogOut className="size-4" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
