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

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const { id } = await params
  const body = await req.json()
  const existing = await db.article.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const data: any = {}
  for (const k of ['title', 'excerpt', 'content', 'coverImage', 'category', 'author', 'status', 'seoTitle', 'seoDescription']) {
    if (k in body) data[k] = body[k]
  }
  if (body.slug && body.slug !== existing.slug) {
    const finalSlug = body.slug.toLowerCase().trim().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/(^-|-$)/g, '')
    const conflict = await db.article.findUnique({ where: { slug: finalSlug } })
    if (!conflict) data.slug = finalSlug
  }
  if (Array.isArray(body.tags)) data.tags = JSON.stringify(body.tags)
  if (body.publishedAt !== undefined) data.publishedAt = new Date(body.publishedAt)
  const updated = await db.article.update({ where: { id }, data })
  return NextResponse.json(normalize(updated))
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const { id } = await params
  await db.article.delete({ where: { id } }).catch(() => {})
  return NextResponse.json({ ok: true })
}
