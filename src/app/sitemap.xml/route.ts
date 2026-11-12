import { db } from '@/lib/db'

/**
 * GET /sitemap.xml
 * Auto-generated XML sitemap covering:
 *   - Home + static storefront routes
 *   - All active products
 *   - All published custom pages
 *   - All published articles (blog)
 *   - All categories (browse pages)
 *
 * Uses NEXT_PUBLIC_SITE_URL env if set, otherwise defaults to http://localhost:3000
 * (you'll set the real domain in .env when deploying to Vercel).
 */
export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

  const [products, pages, articles, categories] = await Promise.all([
    db.product.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true } }),
    db.customPage.findMany({ where: { status: 'published' }, select: { slug: true, updatedAt: true } }),
    db.article.findMany({ where: { status: 'published' }, select: { slug: true, publishedAt: true } }),
    db.category.findMany({ select: { slug: true } }),
  ])

  const now = new Date().toISOString()

  const urls: { loc: string; lastmod?: string; priority: string }[] = [
    { loc: `${baseUrl}/`, lastmod: now, priority: '1.0' },
    { loc: `${baseUrl}/blog`, lastmod: now, priority: '0.8' },
  ]

  // Products
  for (const p of products) {
    urls.push({
      loc: `${baseUrl}/product/${p.slug}`,
      lastmod: p.updatedAt instanceof Date ? p.updatedAt.toISOString() : String(p.updatedAt),
      priority: '0.9',
    })
  }

  // Custom pages
  for (const p of pages) {
    urls.push({
      loc: `${baseUrl}/pages/${p.slug}`,
      lastmod: p.updatedAt instanceof Date ? p.updatedAt.toISOString() : String(p.updatedAt),
      priority: '0.7',
    })
  }

  // Articles
  for (const a of articles) {
    urls.push({
      loc: `${baseUrl}/blog/${a.slug}`,
      lastmod: a.publishedAt instanceof Date ? a.publishedAt.toISOString() : String(a.publishedAt),
      priority: '0.6',
    })
  }

  // Category browse pages
  for (const c of categories) {
    urls.push({
      loc: `${baseUrl}/category/${c.slug}`,
      priority: '0.6',
    })
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>${u.lastmod ? `\n    <lastmod>${u.lastmod}</lastmod>` : ''}
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}
