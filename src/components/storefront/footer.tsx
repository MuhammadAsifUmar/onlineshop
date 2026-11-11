'use client'

import { Mail, Phone, MapPin, Twitter, Instagram, Facebook, Store } from 'lucide-react'
import type { Shop, SettingsMap } from '@/lib/types'

type Props = {
  settings: SettingsMap | undefined
  shops: Shop[] | undefined
  onNavigateShop?: (slug: string) => void
}

export function Footer({ settings, shops, onNavigateShop }: Props) {
  const storeName = settings?.storeName || "Asif's Brothers Store"
  const tagline = settings?.storeTagline || 'Authentic KPK, delivered nationwide.'
  const about = settings?.footerAbout
  const email = settings?.footerEmail
  const phone = settings?.footerPhone
  const address = settings?.footerAddress
  const twitter = settings?.socialTwitter
  const instagram = settings?.socialInstagram
  const facebook = settings?.socialFacebook
  const year = new Date().getFullYear()
  const activeShops = (shops ?? []).filter((s) => s.isActive)

  return (
    <footer className="mt-auto border-t bg-secondary/40">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand + about */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-sm">
                <Store className="size-5" />
              </span>
              <span className="text-lg font-bold tracking-tight">{storeName}</span>
            </div>
            <p className="text-sm font-medium text-foreground">{tagline}</p>
            {about && (
              <p className="text-sm leading-relaxed text-muted-foreground">{about}</p>
            )}
            <div className="flex items-center gap-2 pt-2">
              {twitter && (
                <a
                  href={twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${storeName} on Twitter`}
                  className="flex size-9 items-center justify-center rounded-md border bg-background text-muted-foreground transition hover:text-foreground"
                >
                  <Twitter className="size-4" />
                </a>
              )}
              {instagram && (
                <a
                  href={instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${storeName} on Instagram`}
                  className="flex size-9 items-center justify-center rounded-md border bg-background text-muted-foreground transition hover:text-foreground"
                >
                  <Instagram className="size-4" />
                </a>
              )}
              {facebook && (
                <a
                  href={facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${storeName} on Facebook`}
                  className="flex size-9 items-center justify-center rounded-md border bg-background text-muted-foreground transition hover:text-foreground"
                >
                  <Facebook className="size-4" />
                </a>
              )}
            </div>
          </div>

          {/* Shops */}
          <nav aria-label="Shops" className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-foreground">Shops</h3>
            <ul className="flex flex-col gap-1.5">
              {activeShops.slice(0, 8).map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => onNavigateShop?.(s.slug)}
                    className="inline-flex items-center gap-2 text-sm text-muted-foreground transition hover:text-foreground"
                  >
                    <span
                      className="size-2 rounded-full"
                      style={{ backgroundColor: s.color || 'var(--primary)' }}
                      aria-hidden
                    />
                    {s.name}
                  </button>
                </li>
              ))}
              {activeShops.length === 0 && (
                <li className="text-sm text-muted-foreground">No shops available.</li>
              )}
            </ul>
          </nav>

          {/* Quick links */}
          <nav aria-label="Customer" className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-foreground">Customer</h3>
            <ul className="flex flex-col gap-1.5 text-sm text-muted-foreground">
              <li className="transition hover:text-foreground">Shipping & Delivery</li>
              <li className="transition hover:text-foreground">Returns Policy</li>
              <li className="transition hover:text-foreground">Track Order</li>
              <li className="transition hover:text-foreground">Help Center</li>
            </ul>
          </nav>

          {/* Contact */}
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-foreground">Contact</h3>
            <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
              {email && (
                <li>
                  <a href={`mailto:${email}`} className="inline-flex items-center gap-2 transition hover:text-foreground">
                    <Mail className="size-4 shrink-0" />
                    {email}
                  </a>
                </li>
              )}
              {phone && (
                <li>
                  <a href={`tel:${phone}`} className="inline-flex items-center gap-2 transition hover:text-foreground">
                    <Phone className="size-4 shrink-0" />
                    {phone}
                  </a>
                </li>
              )}
              {address && (
                <li className="inline-flex items-start gap-2">
                  <MapPin className="size-4 shrink-0 translate-y-0.5" />
                  <span>{address}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>
            &copy; {year} {storeName}. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <a
              href="/?view=admin"
              className="transition hover:text-foreground"
            >
              Admin Panel
            </a>
            <span aria-hidden>·</span>
            <span>Crafted with care</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
