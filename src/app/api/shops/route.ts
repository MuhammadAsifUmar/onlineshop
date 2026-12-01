import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizeShop } from '@/lib/api'
import { getCurrentUser, getCurrentShop } from '@/lib/auth/session'
import { cached, invalidateCachePrefix } from '@/lib/cache'

// GET /api/shops — list shops (with product counts).
//
// The STOREFRONT always shows the common marketplace (ALL approved + active
// shops), regardless of who is signed in. A signed-in seller browsing the
// storefront should see every shop, not just their own.
//
// The ADMIN panel, however, scopes a shop_admin to their own shop only —
// detected via ?admin=true (the ShopsManager passes this).
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const isAdminContext = searchParams.get('admin') === 'true'

  // Admin context: a shop_admin only sees their own shop.
  if (isAdminContext) {
    const me = await getCurrentUser()
    if (me?.role === 'shop_admin') {
      const shop = await getCurrentShop(me)
      if (!shop) return NextResponse.json([])
      const withCount = await db.shop.findUnique({
        where: { id: shop.id },
        include: { _count: { select: { products: true } } },
      })
      return NextResponse.json([normalizeShop({ ...withCount, productCount: withCount?._count.products ?? 0 })])
    }
  }

  // Storefront (default): show all shops (approved + active = live on the marketplace).
  // Super admin without ?admin=true also sees all shops (browsing the storefront).
  // Cached for 15s to avoid repeated DB queries on every page load.
  const shops = await cached('shops-storefront', 15_000, async () => {
    const rows = await db.shop.findMany({
      where: { isActive: true, status: 'approved' },
      orderBy: { createdAt: 'asc' },
      include: { _count: { select: { products: true } } },
    })
    return rows.map((s) => normalizeShop({ ...s, productCount: s._count.products }))
  })
  return NextResponse.json(shops)
}

// POST /api/shops — create a shop.
//   super_admin → create in any city (used by admin-created shops).
//   shop_admin  → generally not used (they already have one from /sell), but
//                 allowed only if they don't already own a shop.
export async function POST(req: NextRequest) {
  try {
    const me = await getCurrentUser()
    if (!me) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    if (me.role !== 'super_admin' && me.role !== 'shop_admin') {
      return NextResponse.json({ error: 'Only sellers and admins can create shops' }, { status: 403 })
    }
    if (me && me.role === 'shop_admin') {
      const existing = await getCurrentShop(me)
      if (existing)
        return NextResponse.json({ error: 'You already own a shop' }, { status: 403 })
    }
    const body = await req.json()
    const { name, description, logo, banner, color, tagline, featured, isActive, cityId } = body
    if (!name || !description) {
      return NextResponse.json({ error: 'Name and description are required' }, { status: 400 })
    }
    const slug =
      body.slug ||
      name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    const existing = await db.shop.findUnique({ where: { slug } })
    const finalSlug = existing ? `${slug}-${Date.now().toString(36).slice(-4)}` : slug
    const shop = await db.shop.create({
      data: {
        name,
        slug: finalSlug,
        description,
        logo: logo || 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?auto=format&fit=crop&w=400&q=80',
        banner: banner || logo || 'https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?auto=format&fit=crop&w=1200&q=80',
        color: color || '#f59e0b',
        tagline: tagline || null,
        featured: !!featured,
        isActive: isActive ?? true,
        cityId: cityId || null,
        ownerId: me?.id || null,
      },
    })
    invalidateCachePrefix('shops')
    return NextResponse.json(normalizeShop(shop), { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
