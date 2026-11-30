import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

function serialize(deal: any) {
  return {
    id: deal.id,
    title: deal.title,
    productId: deal.productId,
    discountPercent: deal.discountPercent,
    startsAt: deal.startsAt instanceof Date ? deal.startsAt.toISOString() : String(deal.startsAt),
    endsAt: deal.endsAt instanceof Date ? deal.endsAt.toISOString() : String(deal.endsAt),
    isActive: deal.isActive,
    sortOrder: deal.sortOrder,
    createdAt: deal.createdAt instanceof Date ? deal.createdAt.toISOString() : String(deal.createdAt),
  }
}

// PUT /api/flash-sales/[id] — update a flash deal (admin)
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const { id } = await params
  const body = await req.json()
  const existing = await db.flashSale.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const data: any = {}
  for (const k of ['title', 'productId', 'isActive']) {
    if (k in body) data[k] = body[k]
  }
  if (body.discountPercent !== undefined) {
    const percent = Number(body.discountPercent)
    if (!Number.isFinite(percent) || percent <= 0 || percent > 90) {
      return NextResponse.json({ error: 'discountPercent must be between 1 and 90' }, { status: 400 })
    }
    data.discountPercent = Math.round(percent)
  }
  if (body.startsAt) data.startsAt = new Date(body.startsAt)
  if (body.endsAt) data.endsAt = new Date(body.endsAt)
  if (body.sortOrder !== undefined) data.sortOrder = Number(body.sortOrder)

  const updated = await db.flashSale.update({ where: { id }, data })
  return NextResponse.json(serialize(updated))
}

// DELETE /api/flash-sales/[id] — remove a flash deal (admin)
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const { id } = await params
  await db.flashSale.delete({ where: { id } }).catch(() => {})
  return NextResponse.json({ ok: true })
}
