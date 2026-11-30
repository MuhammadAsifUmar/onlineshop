import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

const normalize = (c: any) => ({
  ...c,
  createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : String(c.createdAt),
})

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const { id } = await params
  const body = await req.json()
  const existing = await db.shippingCourier.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const data: any = {}
  for (const k of ['name', 'code', 'trackingUrl', 'estimatedDays', 'isActive']) {
    if (k in body) data[k] = body[k]
  }
  if (body.slug && body.slug !== existing.slug) {
    const conflict = await db.shippingCourier.findUnique({ where: { slug: body.slug } })
    if (!conflict) data.slug = body.slug
  }
  if (body.rateFlat !== undefined) data.rateFlat = Number(body.rateFlat)
  if (body.rateFreeThreshold !== undefined) data.rateFreeThreshold = Number(body.rateFreeThreshold)
  if (body.sortOrder !== undefined) data.sortOrder = Number(body.sortOrder)
  const updated = await db.shippingCourier.update({ where: { id }, data })
  return NextResponse.json(normalize(updated))
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const { id } = await params
  await db.shippingCourier.delete({ where: { id } }).catch(() => {})
  return NextResponse.json({ ok: true })
}
