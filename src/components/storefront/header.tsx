'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Search, ShoppingCart, Menu, X, ChevronDown, Heart, Loader2, Store } from 'lucide-react'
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
import { LocaleSwitcher } from '@/components/shared/locale-switcher'
import { StoreLogo } from '@/components/shared/store-logo'
import { useT } from '@/lib/i18n'
import { useCustomPages, useCategories, useProducts, useSiteTags } from '@/lib/queries'
import { useCustomer } from '@/lib/customer-store'
import { useWishlist } from '@/lib/wishlist-store'
import { formatCurrency } from '@/lib/api'
import { CategoriesMegaMenu } from './categories-mega-menu'
import { CitySelector } from './city-selector'
import { resolveTagIcon } from '@/lib/tag-icons'
import { NotificationBell } from '@/components/shared/notification-bell'
import { User, Package, LogOut } from 'lucide-react'
import type { Shop, SettingsMap, Product } from '@/lib/types'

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
  const [mounted, setMounted] = useState(false)
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), [])
  const { t } = useT()
  const { data: customPages } = useCustomPages(true)
  const { data: categories } = useCategories()
  const customerProfile = useCustomer((s) => s.profile)
  const customerSignOut = useCustomer((s) => s.signOut)
  const wishlistCount = useWishlist((s) => s.items.length)
  const setWishlistOpen = useWishlist((s) => s.setOpen)
  const storeName = settings?.storeName || process.env.NEXT_PUBLIC_STORE_NAME || "Marketplace"
  const announcementActive = settings?.announcementActive === 'true'
  const announcement = settings?.announcement
  const { data: announcementTags } = useSiteTags(true, 'announcement')
  const activeShops = (shops ?? []).filter((s) => s.isActive)
  const navPages = (customPages ?? [])
    .filter((p) => p.showInNav && p.slug !== 'track-order') // hide old track-order page (replaced by /track in the nav)
    .sort((a,b) => a.sortOrder - b.sortOrder)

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
      {/* Announcement bar — text from Settings, badge pills from Tags & Badges (admin) */}
      {(announcementActive && announcement) || (announcementTags && announcementTags.length > 0) ? (
        <div className="bg-primary text-primary-foreground">
          <div className="mx-auto max-w-7xl px-4 py-2 sm:px-6">
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-center text-xs font-medium sm:text-sm">
              {announcementActive && announcement && <span>{announcement}</span>}
              {(announcementTags ?? []).map((tag) => {
                const Icon = resolveTagIcon(tag.icon)
                return tag.link ? (
                  <a
                    key={tag.id}
                    href={tag.link}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-primary-foreground/15 px-2.5 py-0.5 transition hover:bg-primary-foreground/25"
                  >
                    <Icon className="size-3" aria-hidden />
                    {tag.label}
                  </a>
                ) : (
                  <span key={tag.id} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <Icon className="size-3" aria-hidden style={{ color: tag.color }} />
                    {tag.label}
                  </span>
                )
              })}
            </div>
          </div>
        </div>
      ) : null}

      <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          {/* Mobile menu — only render after mount to avoid Radix ID hydration mismatch */}
          {mounted && (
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
                  Categories
                </div>
                <div className="flex flex-col">
                  {(categories ?? []).length === 0 && (
                    <p className="px-3 py-2 text-xs text-muted-foreground">No categories yet.</p>
                  )}
                  {(categories ?? []).map((c) => (
                    <a
                      key={c.id}
                      href={`/category/${c.slug}`}
                      onClick={() => setMobileOpen(false)}
                      className="rounded-md px-3 py-2 text-left text-sm hover:bg-accent"
                    >
                      {c.name}
                    </a>
                  ))}
                </div>
                <div className="my-2 h-px bg-border" />
                <a
                  href="/blog"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md px-3 py-2 text-left text-sm font-medium hover:bg-accent"
                >
                  Blog
                </a>
                <a
                  href="/contact"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md px-3 py-2 text-left text-sm font-medium hover:bg-accent"
                >
                  Contact
                </a>
                <a
                  href="/track"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-md px-3 py-2 text-left text-sm font-medium hover:bg-accent"
                >
                  Track order
                </a>
                <a
                  href="/sell"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm font-medium text-primary hover:bg-accent"
                >
                  <Store className="size-4" />
                  Sell on marketplace
                </a>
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
          )}

          {/* Logo — admin-uploaded image via Settings, falls back to the store icon */}
          <button
            type="button"
            onClick={goHome}
            className="flex items-center gap-2 text-left transition-opacity hover:opacity-80"
            aria-label={`${storeName} home`}
          >
            <StoreLogo className="size-9" iconClassName="size-5" />
            <span className="hidden text-lg font-bold tracking-tight sm:inline">{storeName}</span>
          </button>

          {/* Desktop nav */}
          <nav className="ml-4 hidden items-center gap-1 md:flex" aria-label="Primary">
            <Button variant="ghost" size="sm" onClick={goHome}>
              {t('nav.home')}
            </Button>
            <CategoriesMegaMenu />
            <Button asChild variant="ghost" size="sm">
              <a href="/blog">Blog</a>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <a href="/track">Track order</a>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <a href="/contact">Contact</a>
            </Button>
            {navPages.map((p) => (
              <Button key={p.id} variant="ghost" size="sm" asChild>
                <a href={`/pages/${p.slug}`} className="gap-1.5">
                  {p.icon && <span className="text-base" aria-hidden>{p.icon}</span>}
                  {p.title}
                </a>
              </Button>
            ))}
          </nav>

          {/* Search (desktop) + autocomplete suggestions */}
          <SearchAutocomplete
            searchValue={searchValue}
            onSearchChange={onSearchChange}
            placeholder={t('search.acrossShops')}
            currency={settings?.currency || 'Rs. '}
          />

          {/* Right actions — Radix components gated behind `mounted` to avoid ID mismatch */}
          <div className="ml-auto flex items-center gap-1 md:ml-2">
            {mounted && <LocaleSwitcher />}
            {/* City selector — anonymous, drives "near you" + area filter */}
            {mounted && (
            <div className="hidden sm:block">
              <CitySelector />
            </div>
            )}
            {/* Sell on marketplace CTA */}
            <Button asChild variant="outline" size="sm" className="hidden md:inline-flex">
              <a href="/sell">
                <Store className="size-4" />
                Sell
              </a>
            </Button>
            {/* Notification bell (only when signed in) */}
            {mounted && customerProfile?.email && <NotificationBell compact />}
            {/* Wishlist (Amazon/AliExpress-style) */}
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              aria-label={`Wishlist with ${wishlistCount} saved item${wishlistCount === 1 ? '' : 's'}`}
              onClick={() => setWishlistOpen(true)}
            >
              <Heart className="size-5" />
              {wishlistCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white shadow-sm">
                  {wishlistCount > 99 ? '99+' : wishlistCount}
                </span>
              )}
            </Button>
            {/* Customer account (replaces the old Admin button — admin is now only reachable via direct URL /?view=admin) */}
            {mounted && (customerProfile?.email ? (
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
            ))}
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

/* ---------------- Search autocomplete (Amazon/Daraz-style) ---------------- */

function useDebouncedValue(value: string, delay = 250): string {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return debounced
}

function SearchAutocomplete({
  searchValue,
  onSearchChange,
  placeholder,
  currency,
}: {
  searchValue: string
  onSearchChange: (value: string) => void
  placeholder: string
  currency: string
}) {
  const [focused, setFocused] = useState(false)
  const debounced = useDebouncedValue(searchValue.trim(), 250)

  // Suggestions are a separate small query (limit 6); the main search view
  // keeps its own larger query. Both hit /api/products with different params.
  const { data: suggestions, isLoading } = useProducts(
    debounced ? { search: debounced, limit: 6 } : undefined
  )
  const showPanel =
    focused && debounced.length > 0 && (!!suggestions || isLoading)

  const results = (suggestions ?? []).filter((p) => p.name)

  return (
    <div className="ml-auto hidden max-w-md flex-1 md:block">
      <label htmlFor="desktop-search" className="sr-only">
        Search products
      </label>
      <div
        className="relative"
        onBlur={(e) => {
          // Close only when focus leaves the whole search group (panel links stay focusable).
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocused(false)
        }}
      >
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="desktop-search"
            type="search"
            placeholder={placeholder}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            onFocus={() => setFocused(true)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setFocused(false)
            }}
            className="pl-9"
            role="combobox"
            aria-expanded={showPanel}
            aria-controls="search-suggestions"
            aria-autocomplete="list"
          />
          {searchValue && (
            <button
              type="button"
              onClick={() => {
                onSearchChange('')
                setFocused(false)
              }}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        {showPanel && (
          <div
            id="search-suggestions"
            role="listbox"
            aria-label="Search suggestions"
            className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-lg"
          >
            {isLoading && (
              <div className="flex items-center gap-2 px-3 py-3 text-sm text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Searching products…
              </div>
            )}
            {!isLoading && results.length === 0 && (
              <div className="px-3 py-3 text-sm text-muted-foreground">
                No products match &ldquo;{debounced}&rdquo;
              </div>
            )}
            {!isLoading && results.length > 0 && (
              <>
                <ul className="max-h-80 overflow-y-auto">
                  {results.map((p) => (
                    <li key={p.id} role="option" aria-selected={false}>
                      <Link
                        href={`/product/${p.slug}`}
                        className="flex items-center gap-3 px-3 py-2 transition-colors hover:bg-accent focus:bg-accent focus:outline-none"
                      >
                        <span className="size-10 shrink-0 overflow-hidden rounded-md border bg-muted">
                          {p.image ? (
                            <img
                              src={p.image}
                              alt=""
                              aria-hidden
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center text-[9px] text-muted-foreground">
                              N/A
                            </span>
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{p.name}</span>
                          <span className="block text-xs text-muted-foreground">
                            {p.shop?.name ?? ''} · {formatCurrency(p.price, currency)}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="flex w-full items-center gap-2 border-t bg-muted/40 px-3 py-2 text-xs font-medium text-primary transition-colors hover:bg-accent"
                  onClick={() => setFocused(false)}
                >
                  <Search className="size-3.5" />
                  See all results for &ldquo;{debounced}&rdquo; below
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
