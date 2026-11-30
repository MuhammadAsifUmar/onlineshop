import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'
import { normalizeProduct } from '@/lib/api'

// Serialize a FlashSale row + its product for the client.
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
    product: deal.product ? normalizeProduct(deal.product) : undefined,
  }
}

// GET /api/flash-sales — flash deals.
//   ?all=true  → every deal (admin manager)
//   (default)  → only ACTIVE deals whose window includes "now", sorted,
//                each with its product (storefront flash deals section).
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const all = searchParams.get('all') === 'true'
  const now = new Date()

  const deals = await db.flashSale.findMany({
    where: all ? {} : { isActive: true, startsAt: { lte: now }, endsAt: { gte: now } },
    orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    include: { product: { include: { shop: true } } },
  })

  // Storefront: drop deals whose product is inactive
  const visible = all ? deals : deals.filter((d) => d.product && d.product.isActive)

  return NextResponse.json(visible.map(serialize))
}

// POST /api/flash-sales — create a flash deal (admin)
export async function POST(req: NextRequest) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const body = await req.json()
  const { productId, discountPercent, endsAt, startsAt, title, isActive, sortOrder } = body
  if (!productId) {
    return NextResponse.json({ error: 'productId is required' }, { status: 400 })
  }
  if (!endsAt) {
    return NextResponse.json({ error: 'endsAt is required' }, { status: 400 })
  }
  const percent = Number(discountPercent)
  if (!Number.isFinite(percent) || percent <= 0 || percent > 90) {
    return NextResponse.json({ error: 'discountPercent must be between 1 and 90' }, { status: 400 })
  }
  const product = await db.product.findUnique({ where: { id: productId } })
  if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 })

  const deal = await db.flashSale.create({
    data: {
      title: title || 'Flash Deals',
      productId,
      discountPercent: Math.round(percent),
      startsAt: startsAt ? new Date(startsAt) : new Date(),
      endsAt: new Date(endsAt),
      isActive: isActive ?? true,
      sortOrder: Number(sortOrder || 0),
    },
    include: { product: { include: { shop: true } } },
  })
  return NextResponse.json(serialize(deal), { status: 201 })
}
