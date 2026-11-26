/**
 * GET /robots.txt
 * Allows all crawlers, points to the sitemap.
 */
export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  const body = `User-agent: *
Allow: /

# Disallow the admin panel (no need to index it)
Disallow: /admin
Disallow: /?view=admin
Disallow: /account
Disallow: /api/

# Sitemap
Sitemap: ${baseUrl}/sitemap.xml
`
  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}
