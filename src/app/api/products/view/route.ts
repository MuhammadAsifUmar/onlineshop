import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

/**
 * POST /api/products/view?productId=...&sessionId=...&cityId=...
 * Records an anonymous product-detail view — the raw signal for the
 * recommendation engine. Idempotent per session+product within 10 minutes
 * (so refreshing a page doesn't inflate the trend numbers).
 */
export async function POST(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const productId = searchParams.get('productId')
  const sessionId = searchParams.get('sessionId')
  if (!productId || !sessionId) {
    return NextResponse.json({ ok: false })
  }
  const product = await db.product.findUnique({ where: { id: productId }, select: { id: true } })
  if (!product) return NextResponse.json({ ok: false })

  // De-dupe: ignore repeats from the same session within 10 minutes.
  const since = new Date(Date.now() - 10 * 60 * 1000)
  const recent = await db.productView.findFirst({
    where: { productId, sessionId, createdAt: { gte: since } },
    select: { id: true },
  })
  if (!recent) {
    const cityId = searchParams.get('cityId') || null
    await db.productView.create({ data: { productId, sessionId, cityId } })
  }
  return NextResponse.json({ ok: true })
}
