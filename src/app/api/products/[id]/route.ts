import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizeProduct } from '@/lib/api'
import { getCurrentUser, getCurrentShop, AuthError } from '@/lib/auth/session'

async function resolve(idOrSlug: string) {
  return (
    (await db.product.findUnique({
      where: { id: idOrSlug },
      include: { shop: true, brand: true, city: true },
    })) ||
    (await db.product.findUnique({
      where: { slug: idOrSlug },
      include: { shop: true, brand: true, city: true },
    }))
  )
}

/**
 * Guard: a shop_admin may only touch products in their own shop.
 * Anonymous users are DENIED in production (no demo mode bypass).
 * Returns the user + authorization result, or throws AuthError.
 */
async function authorizeMutation(existing: { shopId: string }) {
  const me = await getCurrentUser()
  if (!me) {
    // In production: deny. In dev with ENABLE_DEMO_MODE: allow.
    if (process.env.NODE_ENV === 'production' && process.env.ENABLE_DEMO_MODE !== 'true') {
      throw new AuthError('Authentication required', 401)
    }
    return { me: null, authorized: true }
  }
  if (me.role === 'super_admin') return { me, authorized: true }
  if (me.role === 'shop_admin') {
    const shop = await db.shop.findFirst({ where: { ownerId: me.id, id: existing.shopId } })
    if (shop) return { me, authorized: true }
    throw new AuthError('You can only edit products in your own shop', 403)
  }
  throw new AuthError('Access denied', 403)
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const product = await resolve(id)
  if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 })
  return NextResponse.json(normalizeProduct(product))
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const existing = await resolve(id)
    if (!existing) return NextResponse.json({ error: 'Product not found' }, { status: 404 })

    // ── AUTH: require authenticated admin/seller ──
    const { me } = await authorizeMutation(existing)
    const body = await req.json()
  const data: any = {}
  for (const k of ['name', 'description', 'image', 'category', 'isActive', 'featured', 'shopId', 'seoTitle', 'seoDescription', 'brandId', 'cityId']) {
    if (k in body) data[k] = body[k] || null
  }
  if (body.price !== undefined) data.price = Number(body.price)
  if (body.compareAtPrice !== undefined)
    data.compareAtPrice = body.compareAtPrice ? Number(body.compareAtPrice) : null
  if (body.stock !== undefined) data.stock = Number(body.stock)
  if (body.rating !== undefined) data.rating = Number(body.rating)
  if (body.reviewsCount !== undefined) data.reviewsCount = Number(body.reviewsCount)
  if (body.freeShipping !== undefined) data.freeShipping = !!body.freeShipping
  if (body.videoUrl !== undefined) data.videoUrl = body.videoUrl || null
  // Product image gallery (JSON array)
  if (Array.isArray(body.images)) {
    data.images = JSON.stringify(body.images.filter((u: any) => typeof u === 'string').slice(0, 8))
  }
  // Platform control — super admin only can pin/block a product.
  if (body.pinned !== undefined && me?.role === 'super_admin') data.pinned = !!body.pinned
  if (body.blocked !== undefined && me?.role === 'super_admin') data.blocked = !!body.blocked
  if (Array.isArray(body.tags)) data.tags = JSON.stringify(body.tags)
  // Bulk tier pricing (Alibaba-style): [{qty: 3, price: 850}]
  if (Array.isArray(body.priceBreaks)) {
    data.priceBreaks = JSON.stringify(
      body.priceBreaks
        .filter((b: any) => Number(b?.qty) > 1 && Number(b?.price) > 0)
        .map((b: any) => ({ qty: Math.round(Number(b.qty)), price: Number(b.price) }))
    )
  }
  // A shop_admin must not move their product into another shop.
  if (me?.role === 'shop_admin') delete data.shopId
  if (body.name && body.name !== existing.name) {
    const slug = body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    const conflict = await db.product.findUnique({ where: { slug } })
    if (!conflict) data.slug = slug
  }
  const updated = await db.product.update({
    where: { id: existing.id },
    data,
    include: { shop: true, brand: true, city: true },
  })
  return NextResponse.json(normalizeProduct(updated))
  } catch (e: any) {
    if (e?.status) return NextResponse.json({ error: e.message }, { status: e.status })
    return NextResponse.json({ error: 'Failed to update product' }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const existing = await resolve(id)
    if (!existing) return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    // ── AUTH: require authenticated admin/seller ──
    await authorizeMutation(existing)
    await db.product.delete({ where: { id: existing.id } })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    if (e?.status) return NextResponse.json({ error: e.message }, { status: e.status })
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 500 })
  }
}
