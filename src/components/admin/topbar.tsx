'use client'

import { Menu, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LocaleSwitcher } from '@/components/locale-switcher'
import type { AdminSection } from './admin-app'

const TITLES: Record<AdminSection, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Overview of your marketplace' },
  shops: { title: 'Shops', subtitle: 'Manage your shops and their branding' },
  products: { title: 'Products', subtitle: 'Manage products across all shops' },
  orders: { title: 'Orders', subtitle: 'Track and fulfill customer orders' },
  hero: { title: 'Hero Banners', subtitle: 'Manage storefront hero slides' },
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
    </header>
  )
}
