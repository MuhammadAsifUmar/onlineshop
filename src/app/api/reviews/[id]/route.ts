import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

const normalize = (r: any) => {
  let images: string[] = []
  try { images = JSON.parse(r.images || '[]') } catch { images = [] }
  return {
    ...r,
    images,
    createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : String(r.createdAt),
  }
}

/** PUT /api/reviews/[id] — admin moderates: status, adminReply, verified, title, body. */
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const existing = await db.review.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const data: any = {}
  for (const k of ['status', 'adminReply', 'title', 'body']) {
    if (k in body) data[k] = body[k]
  }
  if (body.verified !== undefined) data.verified = !!body.verified
  // If approving, increment the product's reviewCount + recompute rating (best-effort).
  if (body.status && body.status !== existing.status) {
    if (body.status === 'approved' && existing.status !== 'approved') {
      const product = await db.product.findUnique({ where: { id: existing.productId }, select: { id: true, rating: true, reviewsCount: true } })
      if (product) {
        const newCount = product.reviewsCount + 1
        const newRating = Math.max(1, Math.min(5, ((product.rating * product.reviewsCount) + existing.rating) / newCount))
        await db.product.update({ where: { id: product.id }, data: { reviewsCount: newCount, rating: Math.round(newRating * 10) / 10 } })
      }
    } else if (existing.status === 'approved' && body.status !== 'approved') {
      const product = await db.product.findUnique({ where: { id: existing.productId }, select: { id: true, reviewsCount: true } })
      if (product && product.reviewsCount > 0) {
        await db.product.update({ where: { id: product.id }, data: { reviewsCount: product.reviewsCount - 1 } })
      }
    }
  }
  const updated = await db.review.update({ where: { id }, data })
  return NextResponse.json(normalize(updated))
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await db.review.delete({ where: { id } }).catch(() => {})
  return NextResponse.json({ ok: true })
}
