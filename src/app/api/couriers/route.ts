import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

const normalize = (c: any) => ({
  ...c,
  createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : String(c.createdAt),
})

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const onlyActive = searchParams.get('active') === 'true'
  const couriers = await db.shippingCourier.findMany({
    where: onlyActive ? { isActive: true } : {},
    orderBy: { sortOrder: 'asc' },
  })
  return NextResponse.json(couriers.map(normalize))
}

export async function POST(req: NextRequest) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const body = await req.json()
  const { name, slug, code, trackingUrl, rateFlat, rateFreeThreshold, estimatedDays, isActive, sortOrder } = body
  if (!name || !slug) return NextResponse.json({ error: 'name and slug are required' }, { status: 400 })
  const existing = await db.shippingCourier.findUnique({ where: { slug } })
  if (existing) return NextResponse.json({ error: 'Courier with this slug already exists' }, { status: 409 })
  const courier = await db.shippingCourier.create({
    data: {
      name,
      slug,
      code: code || null,
      trackingUrl: trackingUrl || '',
      rateFlat: Number(rateFlat || 200),
      rateFreeThreshold: Number(rateFreeThreshold || 4000),
      estimatedDays: estimatedDays || '2-4 days',
      isActive: !!isActive,
      sortOrder: Number(sortOrder || 0),
    },
  })
  return NextResponse.json(normalize(courier), { status: 201 })
}
