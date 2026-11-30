import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

const normalize = (d: any) => ({
  ...d,
  startsAt: d.startsAt instanceof Date ? d.startsAt.toISOString() : (d.startsAt ?? null),
  endsAt: d.endsAt instanceof Date ? d.endsAt.toISOString() : (d.endsAt ?? null),
  createdAt: d.createdAt instanceof Date ? d.createdAt.toISOString() : String(d.createdAt),
})

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const onlyActive = searchParams.get('active') === 'true'
  const discounts = await db.discount.findMany({
    where: onlyActive ? { isActive: true } : {},
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json(discounts.map(normalize))
}

export async function POST(req: NextRequest) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const body = await req.json()
  const { code, description, type, value, minOrder, maxDiscount, usageLimit, perCustomerLimit, startsAt, endsAt, isActive, appliesTo, shopId, category } = body
  if (!code) return NextResponse.json({ error: 'code is required' }, { status: 400 })
  const existing = await db.discount.findUnique({ where: { code: code.toUpperCase() } })
  if (existing) return NextResponse.json({ error: 'Discount code already exists' }, { status: 409 })
  const discount = await db.discount.create({
    data: {
      code: code.toUpperCase(),
      description: description || '',
      type: type || 'percent',
      value: Number(value || 0),
      minOrder: Number(minOrder || 0),
      maxDiscount: maxDiscount ? Number(maxDiscount) : null,
      usageLimit: usageLimit ? Number(usageLimit) : null,
      perCustomerLimit: Number(perCustomerLimit || 1),
      startsAt: startsAt ? new Date(startsAt) : null,
      endsAt: endsAt ? new Date(endsAt) : null,
      isActive: !!isActive,
      appliesTo: appliesTo || 'all',
      shopId: shopId || null,
      category: category || null,
    },
  })
  return NextResponse.json(normalize(discount), { status: 201 })
}
