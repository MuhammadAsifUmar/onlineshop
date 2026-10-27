import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizeShop } from '@/lib/api'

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
  if (!shop) return NextResponse.json({ error: 'Shop not found' }, { status: 404 })
  const count = await db.product.count({ where: { shopId: shop.id, isActive: true } })
  return NextResponse.json(normalizeShop({ ...shop, productCount: count }))
}

// PUT /api/shops/[id] — update shop (admin)
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const existing = await resolve(id)
  if (!existing) return NextResponse.json({ error: 'Shop not found' }, { status: 404 })
  const data: any = {}
  for (const k of ['name', 'description', 'logo', 'banner', 'color', 'tagline', 'featured', 'isActive']) {
    if (k in body) data[k] = body[k]
  }
  if (body.name && body.name !== existing.name) {
    const slug = body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    const conflict = await db.shop.findUnique({ where: { slug } })
    if (!conflict) data.slug = slug
  }
  const updated = await db.shop.update({ where: { id: existing.id }, data })
  return NextResponse.json(normalizeShop(updated))
}

// DELETE /api/shops/[id] — delete shop (cascades products)
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const existing = await resolve(id)
  if (!existing) return NextResponse.json({ error: 'Shop not found' }, { status: 404 })
  await db.shop.delete({ where: { id: existing.id } })
  return NextResponse.json({ ok: true })
}
