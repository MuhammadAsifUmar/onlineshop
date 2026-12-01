import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

const normalize = (a: any) => {
  let tags: string[] = []
  try { tags = JSON.parse(a.tags || '[]') } catch { tags = [] }
  return {
    ...a,
    tags,
    publishedAt: a.publishedAt instanceof Date ? a.publishedAt.toISOString() : String(a.publishedAt),
    createdAt: a.createdAt instanceof Date ? a.createdAt.toISOString() : String(a.createdAt),
  }
}

// GET /api/articles — list. ?published=true returns only published. ?category=Recipes filters.
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const onlyPublished = searchParams.get('published') === 'true'
  const category = searchParams.get('category')
  const where: any = {}
  if (onlyPublished) where.status = 'published'
  if (category && category !== 'all') where.category = category
  const articles = await db.article.findMany({
    where,
    orderBy: { publishedAt: 'desc' },
  })
  return NextResponse.json(articles.map(normalize))
}

// POST /api/articles — create
export async function POST(req: NextRequest) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const body = await req.json()
  const { title, slug, excerpt, content, coverImage, category, author, tags, status, publishedAt, seoTitle, seoDescription } = body
  if (!title || !slug) return NextResponse.json({ error: 'title and slug are required' }, { status: 400 })
  const finalSlug = slug.toLowerCase().trim().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/(^-|-$)/g, '')
  const existing = await db.article.findUnique({ where: { slug: finalSlug } })
  if (existing) return NextResponse.json({ error: 'An article with this slug already exists' }, { status: 409 })
  const article = await db.article.create({
    data: {
      title,
      slug: finalSlug,
      excerpt: excerpt || '',
      content: content || '',
      coverImage: coverImage || null,
      category: category || null,
      author: author || process.env.NEXT_PUBLIC_STORE_NAME || "Marketplace",
      tags: JSON.stringify(Array.isArray(tags) ? tags : []),
      status: status || 'published',
      publishedAt: publishedAt ? new Date(publishedAt) : new Date(),
      seoTitle: seoTitle || null,
      seoDescription: seoDescription || null,
    },
  })
  return NextResponse.json(normalize(article), { status: 201 })
}
