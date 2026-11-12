'use client'

import { useState } from 'react'
import { Search, ShoppingCart, Menu, X, Store, Settings, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { LocaleSwitcher } from '@/components/locale-switcher'
import { useT } from '@/lib/i18n'
import { useCustomPages } from '@/lib/queries'
import { useCustomer } from '@/lib/customer-store'
import { User, Package, LogOut } from 'lucide-react'
import type { Shop, SettingsMap } from '@/lib/types'

type Props = {
  settings: SettingsMap | undefined
  shops: Shop[] | undefined
  shopsLoading?: boolean
  searchValue: string
  onSearchChange: (value: string) => void
  onNavigateShop: (slug: string | null) => void
  onCartClick: () => void
  itemCount: number
  currentShopSlug?: string | null
}

export function Header({
  settings,
  shops,
  shopsLoading,
  searchValue,
  onSearchChange,
  onNavigateShop,
  onCartClick,
  itemCount,
  currentShopSlug,
}: Props) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const { t } = useT()
  const { data: customPages } = useCustomPages(true)
  const customerProfile = useCustomer((s) => s.profile)
  const customerSignOut = useCustomer((s) => s.signOut)
  const storeName = settings?.storeName || "Asif's Brothers Store"
  const announcementActive = settings?.announcementActive === 'true'
  const announcement = settings?.announcement
  const activeShops = (shops ?? []).filter((s) => s.isActive)
  const navPages = (customPages ?? []).filter((p) => p.showInNav).sort((a,b) => a.sortOrder - b.sortOrder)

  const goShop = (slug: string) => {
    onNavigateShop(slug)
    setMobileOpen(false)
  }
  const goHome = () => {
    onNavigateShop(null)
    setMobileOpen(false)
  }

  return (
    <>
      {announcementActive && announcement && (
        <div className="bg-primary text-primary-foreground">
          <div className="mx-auto max-w-7xl px-4 py-2 text-center text-xs font-medium sm:px-6 sm:text-sm">
            {announcement}
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          {/* Mobile menu */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                aria-label="Open menu"
              >
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 max-w-[85vw] gap-0 p-0">
              <SheetHeader className="border-b">
                <SheetTitle className="pr-8 text-left">{storeName}</SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col gap-2 p-4" aria-label="Mobile">
                <button
                  type="button"
                  onClick={goHome}
                  className="rounded-md px-3 py-2 text-left text-sm font-medium hover:bg-accent"
                >
                  Home
                </button>
                <div className="px-3 pb-1 pt-3 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Shops
                </div>
                {shopsLoading ? (
                  <div className="space-y-2 px-3">
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-full" />
                    <Skeleton className="h-6 w-full" />
                  </div>
                ) : (
                  <div className="flex flex-col">
                    {activeShops.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => goShop(s.slug)}
                        className="flex items-center justify-between rounded-md px-3 py-2 text-left text-sm hover:bg-accent"
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: s.color || 'var(--primary)' }}
                            aria-hidden
                          />
                          {s.name}
                        </span>
                        <Badge variant="secondary" className="text-[10px]">
                          {s.productCount ?? 0}
                        </Badge>
                      </button>
                    ))}
                    {activeShops.length === 0 && (
                      <p className="px-3 py-2 text-xs text-muted-foreground">No shops available.</p>
                    )}
                  </div>
                )}
                <div className="my-2 h-px bg-border" />
                <div className="px-3 pb-1 pt-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Pages
                </div>
                <div className="flex flex-col">
                  {navPages.length === 0 && (
                    <p className="px-3 py-2 text-xs text-muted-foreground">No pages yet.</p>
                  )}
                  {navPages.map((p) => (
                    <a
                      key={p.id}
                      href={`/pages/${p.slug}`}
                      className="flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-medium hover:bg-accent"
                    >
                      {p.icon && <span aria-hidden>{p.icon}</span>}
                      {p.title}
                    </a>
                  ))}
                </div>
                <div className="my-2 h-px bg-border" />
                {/* Customer account (mobile) — replaces the old Admin Panel link */}
                {customerProfile?.email ? (
                  <>
                    <a
                      href="/account"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-medium hover:bg-accent"
                    >
                      <span className="size-6 rounded-full bg-primary/15 text-primary flex items-center justify-center text-xs font-semibold">
                        {customerProfile.name.charAt(0).toUpperCase()}
                      </span>
                      {customerProfile.name.split(' ')[0]} · My orders
                    </a>
                    <button
                      type="button"
                      onClick={() => { customerSignOut(); setMobileOpen(false) }}
                      className="flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-medium text-destructive hover:bg-accent w-full"
                    >
                      <LogOut className="size-4" />
                      Sign out
                    </button>
                  </>
                ) : (
                  <a
                    href="/account/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-medium hover:bg-accent"
                  >
                    <User className="size-4" />
                    Sign in / Create account
                  </a>
                )}
              </nav>

              <div className="border-t p-4">
                <label htmlFor="mobile-search" className="sr-only">
                  Search products
                </label>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="mobile-search"
                    type="search"
                    placeholder="Search products…"
                    value={searchValue}
                    onChange={(e) => onSearchChange(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>
            </SheetContent>
          </Sheet>

          {/* Logo */}
          <button
            type="button"
            onClick={goHome}
            className="flex items-center gap-2 text-left transition-opacity hover:opacity-80"
            aria-label={`${storeName} home`}
          >
            <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-sm">
              <Store className="size-5" />
            </span>
            <span className="hidden text-lg font-bold tracking-tight sm:inline">{storeName}</span>
          </button>

          {/* Desktop nav */}
          <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Primary">
            <Button variant="ghost" size="sm" onClick={goHome}>
              {t('nav.home')}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="gap-1">
                  {t('nav.shops')}
                  <ChevronDown className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-64">
                <DropdownMenuLabel className="text-xs uppercase tracking-wide text-muted-foreground">
                  {t('nav.shops')}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {shopsLoading ? (
                  <div className="px-2 py-1">
                    <Skeleton className="h-6 w-full" />
                  </div>
                ) : activeShops.length === 0 ? (
                  <div className="px-2 py-2 text-sm text-muted-foreground">No shops yet.</div>
                ) : (
                  activeShops.map((s) => (
                    <DropdownMenuItem
                      key={s.id}
                      onSelect={() => goShop(s.slug)}
                      className="flex items-center justify-between"
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className="size-2.5 rounded-full"
                          style={{ backgroundColor: s.color || 'var(--primary)' }}
                          aria-hidden
                        />
                        {s.name}
                      </span>
                      <Badge variant="secondary" className="text-[10px]">
                        {s.productCount ?? 0}
                      </Badge>
                    </DropdownMenuItem>
                  ))
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            {navPages.map((p) => (
              <Button key={p.id} variant="ghost" size="sm" asChild>
                <a href={`/pages/${p.slug}`} className="gap-1.5">
                  {p.icon && <span className="text-base" aria-hidden>{p.icon}</span>}
                  {p.title}
                </a>
              </Button>
            ))}
          </nav>

          {/* Search (desktop) */}
          <div className="ml-auto hidden flex-1 max-w-md md:block">
            <label htmlFor="desktop-search" className="sr-only">
              Search products
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="desktop-search"
                type="search"
                placeholder={t('search.acrossShops')}
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-9"
              />
              {searchValue && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          </div>

          {/* Right actions */}
          <div className="ml-auto flex items-center gap-1 md:ml-2">
            <LocaleSwitcher />
            {/* Customer account (replaces the old Admin button — admin is now only reachable via direct URL /?view=admin) */}
            {customerProfile?.email ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-1.5">
                    <span className="size-6 rounded-full bg-primary/15 text-primary flex items-center justify-center text-xs font-semibold">
                      {customerProfile.name.charAt(0).toUpperCase()}
                    </span>
                    <span className="hidden sm:inline max-w-24 truncate">{customerProfile.name.split(' ')[0]}</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-sm font-medium truncate">{customerProfile.name}</span>
                      <span className="text-xs text-muted-foreground truncate">{customerProfile.email}</span>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <a href="/account"><Package className="size-4" /> My orders</a>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href="/account"><User className="size-4" /> My profile</a>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={customerSignOut} className="text-destructive focus:text-destructive">
                    <LogOut className="size-4" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button asChild variant="ghost" size="sm">
                <a href="/account/login">
                  <User className="size-4" />
                  <span className="hidden sm:inline">Sign in</span>
                </a>
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              aria-label={`Cart with ${itemCount} item${itemCount === 1 ? '' : 's'}`}
              onClick={onCartClick}
            >
              <ShoppingCart className="size-5" />
              {itemCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground shadow-sm">
                  {itemCount > 99 ? '99+' : itemCount}
                </span>
              )}
            </Button>
          </div>
        </div>

        {/* Current-shop context strip */}
        {currentShopSlug && (
          <div className="border-t bg-muted/40">
            <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-1.5 text-xs text-muted-foreground sm:px-6">
              <span>Shopping in:</span>
              <Badge variant="secondary" className="text-[10px]">
                {shops?.find((s) => s.slug === currentShopSlug)?.name ?? currentShopSlug}
              </Badge>
            </div>
          </div>
        )}
      </header>
    </>
  )
}
