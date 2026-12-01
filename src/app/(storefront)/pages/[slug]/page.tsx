import { notFound, redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { TrackOrderForm } from '@/components/storefront/track-order-form'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props) {
  const { slug } = await params
  const page = await db.customPage.findUnique({ where: { slug } })
  if (!page || page.status !== 'published') return { title: 'Page not found' }
  return {
    title: page.seoTitle || `${page.title} — Marketplace`,
    description: page.seoDescription || page.excerpt,
  }
}

export default async function CustomPageView({ params }: Props) {
  const { slug } = await params
  // The old static "Track Order" page is replaced by the dynamic /track page
  // (which supports order number, phone, or email lookup). Redirect there.
  if (slug === 'track-order') redirect('/track')

  const page = await db.customPage.findUnique({ where: { slug } })
  if (!page || page.status !== 'published') notFound()

  const settings = await db.setting.findMany()
  const smap: Record<string, string> = {}
  for (const s of settings) smap[s.key] = s.value

  // Special-case the "Track Order" page — inject the live tracking form
  // after the page content so customers can look up their order by number.
  const isTrackOrderPage = slug === 'track-order'

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Announcement bar (matches storefront) */}
      {smap.announcementActive === 'true' && smap.announcement && (
        <div className="bg-primary text-primary-foreground">
          <div className="mx-auto max-w-7xl px-4 py-2 text-center text-xs font-medium sm:px-6 sm:text-sm">
            {smap.announcement}
          </div>
        </div>
      )}

      {/* Minimal header */}
      <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-6">
          <a href="/" className="flex items-center gap-2 text-left">
            <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-sm">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-5" aria-hidden>
                <path d="M3 9l1-5h16l1 5M3 9v11a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V9M3 9h18" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="text-lg font-bold tracking-tight">
              {smap.storeName || process.env.NEXT_PUBLIC_STORE_NAME || "Marketplace"}
            </span>
          </a>
          <a
            href="/"
            className="text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            ← Back to store
          </a>
        </div>
      </header>

      {/* Page content */}
      <main className="relative mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-16">
        <div className="pointer-events-none absolute inset-x-8 top-8 -z-0 h-64 rounded-full bg-primary/10 blur-3xl" />
        <section className="relative z-10 overflow-hidden rounded-3xl border bg-card/80 p-6 shadow-xl backdrop-blur sm:p-10">
          {page.icon && (
            <div className="mb-3 text-5xl drop-shadow-sm" aria-hidden>{page.icon}</div>
          )}
          <h1 className="mb-3 text-4xl font-black tracking-tight sm:text-6xl">{page.title}</h1>
          {page.excerpt && (
            <p className="max-w-3xl text-lg text-muted-foreground sm:text-xl">{page.excerpt}</p>
          )}
          <div className="my-8 h-px bg-gradient-to-r from-primary/60 via-border to-transparent" />
          <article
          className="prose-content max-w-none text-foreground leading-relaxed
            [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:mt-8 [&_h2]:mb-3
            [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:mt-6 [&_h3]:mb-2
            [&_p]:mb-4 [&_p]:text-base
            [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4 [&_ul]:space-y-1.5
            [&_li]:text-base
            [&_strong]:font-semibold [&_strong]:text-foreground
            [&_a]:text-primary [&_a]:underline
            [&_img]:my-6 [&_img]:w-full [&_img]:rounded-2xl [&_img]:object-cover [&_img]:shadow-lg
            [&_figure]:my-8 [&_figcaption]:mt-2 [&_figcaption]:text-center [&_figcaption]:text-sm [&_figcaption]:text-muted-foreground"
          dangerouslySetInnerHTML={{ __html: page.content }}
          />
        </section>

        {/* Inject live tracking form on the Track Order page */}
        {isTrackOrderPage && (
          <div className="mt-8 pt-6 border-t">
            <TrackOrderForm settings={smap} />
          </div>
        )}
      </main>

      {/* Minimal footer */}
      <footer className="mt-auto border-t bg-card">
        <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 text-center text-sm text-muted-foreground">
          <p>
            © {new Date().getFullYear()} {smap.storeName || process.env.NEXT_PUBLIC_STORE_NAME || "Marketplace"}. All rights reserved.
          </p>
          {smap.footerEmail && (
            <p className="mt-1">
              <a href={`mailto:${smap.footerEmail}`} className="hover:text-foreground hover:underline">
                {smap.footerEmail}
              </a>
            </p>
          )}
        </div>
      </footer>
    </div>
  )
}
