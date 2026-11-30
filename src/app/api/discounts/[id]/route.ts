import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

const normalize = (d: any) => ({
  ...d,
  startsAt: d.startsAt instanceof Date ? d.startsAt.toISOString() : (d.startsAt ?? null),
  endsAt: d.endsAt instanceof Date ? d.endsAt.toISOString() : (d.endsAt ?? null),
  createdAt: d.createdAt instanceof Date ? d.createdAt.toISOString() : String(d.createdAt),
})

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const { id } = await params
  const body = await req.json()
  const existing = await db.discount.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const data: any = {}
  for (const k of ['description', 'type', 'isActive', 'appliesTo', 'shopId', 'category', 'adminReply']) {
    if (k in body) data[k] = body[k]
  }
  if (body.code && body.code.toUpperCase() !== existing.code) {
    const conflict = await db.discount.findUnique({ where: { code: body.code.toUpperCase() } })
    if (!conflict) data.code = body.code.toUpperCase()
  }
  if (body.value !== undefined) data.value = Number(body.value)
  if (body.minOrder !== undefined) data.minOrder = Number(body.minOrder)
  if (body.maxDiscount !== undefined) data.maxDiscount = body.maxDiscount ? Number(body.maxDiscount) : null
  if (body.usageLimit !== undefined) data.usageLimit = body.usageLimit ? Number(body.usageLimit) : null
  if (body.perCustomerLimit !== undefined) data.perCustomerLimit = Number(body.perCustomerLimit)
  if (body.startsAt !== undefined) data.startsAt = body.startsAt ? new Date(body.startsAt) : null
  if (body.endsAt !== undefined) data.endsAt = body.endsAt ? new Date(body.endsAt) : null
  const updated = await db.discount.update({ where: { id }, data })
  return NextResponse.json(normalize(updated))
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const { id } = await params
  await db.discount.delete({ where: { id } }).catch(() => {})
  return NextResponse.json({ ok: true })
}
