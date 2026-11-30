import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const { id } = await params
  const body = await req.json()
  const existing = await db.heroSlide.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const data: any = {}
  for (const k of ['title', 'subtitle', 'image', 'ctaText', 'ctaLink', 'order', 'isActive', 'bgColor']) {
    if (k in body) data[k] = body[k]
  }
  if (data.order !== undefined) data.order = Number(data.order)
  const updated = await db.heroSlide.update({ where: { id }, data })
  return NextResponse.json(updated)
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const { id } = await params
  await db.heroSlide.delete({ where: { id } }).catch(() => {})
  return NextResponse.json({ ok: true })
}
