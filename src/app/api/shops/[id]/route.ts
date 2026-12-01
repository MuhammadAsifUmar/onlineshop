import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizeShop } from '@/lib/api'
import { getCurrentUser } from '@/lib/auth/session'
import { invalidateCachePrefix } from '@/lib/cache'

// Resolve shop by id OR slug
async function resolve(idOrSlug: string) {
  return (
    (await db.shop.findUnique({ where: { id: idOrSlug } })) ||
    (await db.shop.findUnique({ where: { slug: idOrSlug } }))
  )
}

// GET /api/shops/[id] — single shop (by id or slug), includes product count
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const shop = await resolve(id)
  if (!shop || !shop.isActive || shop.status !== 'approved') return NextResponse.json({ error: 'Shop not found' }, { status: 404 })
  const count = await db.product.count({ where: { shopId: shop.id, isActive: true } })
  return NextResponse.json(normalizeShop({ ...shop, productCount: count }))
}

// PUT /api/shops/[id] — update shop.
//   super_admin → any shop, can change cityId + featured + ownerId.
//   shop_admin  → only their own shop; cannot change featured/ownerId/slug-forcibly.
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await req.json()
    const existing = await resolve(id)
    if (!existing) return NextResponse.json({ error: 'Shop not found' }, { status: 404 })

    // ── AUTH: require authentication ──
    const me = await getCurrentUser()
    if (!me) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    if (me?.role === 'shop_admin') {
      // Must be the owner.
      if (existing.ownerId !== me.id)
        return NextResponse.json({ error: 'You can only edit your own shop' }, { status: 403 })
    } else if (me && me.role !== 'super_admin') {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 })
    }

    const data: any = {}
    const allowed = me?.role === 'super_admin'
      ? ['name', 'description', 'logo', 'banner', 'color', 'tagline', 'featured', 'isActive', 'cityId', 'ownerId']
      : ['name', 'description', 'logo', 'banner', 'color', 'tagline', 'isActive', 'cityId']
    for (const k of allowed) {
      if (k in body) data[k] = body[k] ?? null
    }
    if (body.name && body.name !== existing.name) {
      const slug = body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
      const conflict = await db.shop.findUnique({ where: { slug } })
      if (!conflict) data.slug = slug
    }
    const updated = await db.shop.update({ where: { id: existing.id }, data })
    invalidateCachePrefix('shops')
    return NextResponse.json(normalizeShop(updated))
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed to update shop' }, { status: 500 })
  }
}

// DELETE /api/shops/[id] — delete shop (cascades products).
//   super_admin ONLY. Anonymous + sellers + customers → 401/403.
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    // ── AUTH: require super admin ──
    const me = await getCurrentUser()
    if (!me) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    if (me.role !== 'super_admin')
      return NextResponse.json({ error: 'Only the platform owner can delete shops' }, { status: 403 })
    const { id } = await params
    const existing = await resolve(id)
    if (!existing) return NextResponse.json({ error: 'Shop not found' }, { status: 404 })
    await db.shop.delete({ where: { id: existing.id } })
    invalidateCachePrefix('shops')
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed to delete shop' }, { status: 500 })
  }
}
