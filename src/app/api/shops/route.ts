import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizeShop } from '@/lib/api'

// GET /api/shops — list all shops (with product counts)
export async function GET() {
  const shops = await db.shop.findMany({
    orderBy: { createdAt: 'asc' },
    include: { _count: { select: { products: true } } },
  })
  const out = shops.map((s) =>
    normalizeShop({ ...s, productCount: s._count.products })
  )
  return NextResponse.json(out)
}

// POST /api/shops — create a shop (admin)
export async function POST(req: NextRequest) {
  const body = await req.json()
  const { name, description, logo, banner, color, tagline, featured, isActive } = body
  if (!name || !description) {
    return NextResponse.json({ error: 'Name and description are required' }, { status: 400 })
  }
  const slug =
    body.slug ||
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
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
    },
  })
  return NextResponse.json(normalizeShop(shop), { status: 201 })
}
