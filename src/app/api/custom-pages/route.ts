import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

const normalize = (p: any) => ({
  ...p,
  createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : String(p.createdAt),
})

// GET /api/custom-pages — list. ?published=true returns only published (for storefront).
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const onlyPublished = searchParams.get('published') === 'true'
  const pages = await db.customPage.findMany({
    where: onlyPublished ? { status: 'published' } : {},
    orderBy: { sortOrder: 'asc' },
  })
  return NextResponse.json(pages.map(normalize))
}

// POST /api/custom-pages — create
export async function POST(req: NextRequest) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const body = await req.json()
  const { title, slug, content, excerpt, icon, showInNav, showInFooter, footerSection, sortOrder, seoTitle, seoDescription, status } = body
  if (!title || !slug) {
    return NextResponse.json({ error: 'title and slug are required' }, { status: 400 })
  }
  const finalSlug = slug.toLowerCase().trim().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/(^-|-$)/g, '')
  const existing = await db.customPage.findUnique({ where: { slug: finalSlug } })
  if (existing) {
    return NextResponse.json({ error: 'A page with this slug already exists' }, { status: 409 })
  }
  const page = await db.customPage.create({
    data: {
      title,
      slug: finalSlug,
      content: content || '',
      excerpt: excerpt || '',
      icon: icon || null,
      showInNav: showInNav ?? true,
      showInFooter: showInFooter ?? true,
      footerSection: footerSection || 'company',
      sortOrder: Number(sortOrder || 0),
      seoTitle: seoTitle || null,
      seoDescription: seoDescription || null,
      status: status || 'published',
    },
  })
  return NextResponse.json(normalize(page), { status: 201 })
}
