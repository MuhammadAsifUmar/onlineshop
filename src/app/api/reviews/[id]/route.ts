import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser, getCurrentShop, requireSuperAdmin, AuthError } from '@/lib/auth/session'

const normalize = (r: any) => {
  let images: string[] = []
  try { images = JSON.parse(r.images || '[]') } catch { images = [] }
  return {
    ...r,
    images,
    createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : String(r.createdAt),
  }
}

/** PUT /api/reviews/[id] — admin or shop owner moderates: status, adminReply, verified. */
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    // Require auth: super admin OR the seller who owns the reviewed product.
    const me = await getCurrentUser()
    if (!me) throw new AuthError('Authentication required', 401)
    const { id } = await params
    const existing = await db.review.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    
    // If seller, verify they own the product's shop.
    if (me.role === 'shop_admin') {
      const product = await db.product.findUnique({ where: { id: existing.productId }, select: { shopId: true } })
      const shop = await getCurrentShop(me)
      if (!product || !shop || product.shopId !== shop.id) {
        throw new AuthError('You can only moderate reviews on your own products', 403)
      }
    } else if (me.role !== 'super_admin') {
      throw new AuthError('Only admins and sellers can moderate reviews', 403)
    }
    
    const body = await req.json()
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
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    // Require auth: super admin OR the seller who owns the reviewed product.
    const me = await getCurrentUser()
    if (!me) throw new AuthError('Authentication required', 401)
    const { id } = await params
    const existing = await db.review.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    
    if (me.role === 'shop_admin') {
      const product = await db.product.findUnique({ where: { id: existing.productId }, select: { shopId: true } })
      const shop = await getCurrentShop(me)
      if (!product || !shop || product.shopId !== shop.id) {
        throw new AuthError('You can only delete reviews on your own products', 403)
      }
    } else if (me.role !== 'super_admin') {
      throw new AuthError('Only admins and sellers can delete reviews', 403)
    }
    
    await db.review.delete({ where: { id } }).catch(() => {})
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}
