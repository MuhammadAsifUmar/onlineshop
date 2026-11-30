import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

const normalize = (p: any) => ({
  ...p,
  createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : String(p.createdAt),
})

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const { id } = await params
  const body = await req.json()
  const existing = await db.customPage.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const data: any = {}
  for (const k of ['title', 'content', 'excerpt', 'icon', 'showInNav', 'showInFooter', 'footerSection', 'seoTitle', 'seoDescription', 'status']) {
    if (k in body) data[k] = body[k]
  }
  if (body.sortOrder !== undefined) data.sortOrder = Number(body.sortOrder)
  if (body.slug && body.slug !== existing.slug) {
    const finalSlug = body.slug.toLowerCase().trim().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/(^-|-$)/g, '')
    const conflict = await db.customPage.findUnique({ where: { slug: finalSlug } })
    if (!conflict) data.slug = finalSlug
  }

  const updated = await db.customPage.update({ where: { id }, data })
  return NextResponse.json(normalize(updated))
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const { id } = await params
  await db.customPage.delete({ where: { id } }).catch(() => {})
  return NextResponse.json({ ok: true })
}
