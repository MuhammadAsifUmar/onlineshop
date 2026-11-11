'use client'

import { Mail, Phone, MapPin, Store } from 'lucide-react'
import type { Shop, SettingsMap } from '@/lib/types'
import { useSocialLinks, useCustomPages } from '@/lib/queries'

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
  const year = new Date().getFullYear()
  const activeShops = (shops ?? []).filter((s) => s.isActive)

  // Dynamic social links + footer pages from the DB (admin-managed)
  const { data: socialLinks } = useSocialLinks(true)
  const { data: customPages } = useCustomPages(true)

  const activeSocial = (socialLinks ?? []).filter((s) => s.url).sort((a, b) => a.sortOrder - b.sortOrder)
  const companyPages = (customPages ?? [])
    .filter((p) => p.showInFooter && p.footerSection === 'company')
    .sort((a, b) => a.sortOrder - b.sortOrder)
  const customerPages = (customPages ?? [])
    .filter((p) => p.showInFooter && p.footerSection === 'customer')
    .sort((a, b) => a.sortOrder - b.sortOrder)
  const aboutPages = (customPages ?? [])
    .filter((p) => p.showInFooter && p.footerSection === 'about')
    .sort((a, b) => a.sortOrder - b.sortOrder)

  return (
    <footer className="mt-auto border-t bg-secondary/40">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand + about + social icons */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-sm">
                <Store className="size-5" />
              </span>
              <span className="text-lg font-bold tracking-tight">{storeName}</span>
            </div>
            <p className="text-sm font-medium text-foreground">{tagline}</p>
            {about && (
              <p className="text-sm leading-relaxed text-muted-foreground line-clamp-4">{about}</p>
            )}
            {activeSocial.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-2">
                {activeSocial.map((s) => (
                  <a
                    key={s.id}
                    href={s.url}
                    target={s.url.startsWith('mailto:') ? undefined : '_blank'}
                    rel={s.url.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                    aria-label={`${storeName} on ${s.displayName}`}
                    title={s.displayName}
                    className="flex size-9 items-center justify-center rounded-md border bg-background text-base transition hover:bg-primary hover:text-primary-foreground hover:border-primary"
                  >
                    <span aria-hidden>{s.icon || s.platform[0]?.toUpperCase()}</span>
                  </a>
                ))}
              </div>
            )}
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

          {/* Customer Service (dynamic from custom pages) */}
          <nav aria-label="Customer Service" className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold uppercase tracking-wide text-foreground">Customer Service</h3>
            <ul className="flex flex-col gap-1.5 text-sm">
              {customerPages.length > 0 ? (
                customerPages.map((p) => (
                  <li key={p.id}>
                    <a
                      href={`/pages/${p.slug}`}
                      className="text-muted-foreground transition hover:text-foreground hover:underline"
                    >
                      {p.title}
                    </a>
                  </li>
                ))
              ) : (
                <li className="text-muted-foreground">No pages yet.</li>
              )}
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

        {/* Company links row (dynamic) */}
        {(companyPages.length > 0 || aboutPages.length > 0) && (
          <div className="mt-8 pt-6 border-t">
            <nav aria-label="Company" className="flex flex-wrap gap-x-5 gap-y-2">
              {[...companyPages, ...aboutPages].map((p) => (
                <a
                  key={p.id}
                  href={`/pages/${p.slug}`}
                  className="text-sm text-muted-foreground transition hover:text-foreground hover:underline"
                >
                  {p.icon ? `${p.icon} ` : ''}{p.title}
                </a>
              ))}
            </nav>
          </div>
        )}

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t pt-6 text-xs text-muted-foreground sm:flex-row">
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
            <span>Crafted in Charsadda, KPK</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
