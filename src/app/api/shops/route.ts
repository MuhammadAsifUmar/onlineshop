import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizeShop } from '@/lib/api'
import { getCurrentUser, getCurrentShop } from '@/lib/auth/session'

// GET /api/shops — list shops (with product counts).
//   super_admin → all shops.
//   shop_admin  → only their own shop.
export async function GET() {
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
  const shops = await db.shop.findMany({
    orderBy: { createdAt: 'asc' },
    include: { _count: { select: { products: true } } },
  })
  const out = shops.map((s) => normalizeShop({ ...s, productCount: s._count.products }))
  return NextResponse.json(out)
}

// POST /api/shops — create a shop.
//   super_admin → create in any city (used by admin-created shops).
//   shop_admin  → generally not used (they already have one from /sell), but
//                 allowed only if they don't already own a shop.
export async function POST(req: NextRequest) {
  try {
    const me = await getCurrentUser()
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
    return NextResponse.json(normalizeShop(shop), { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
