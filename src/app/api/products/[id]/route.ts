import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizeProduct } from '@/lib/api'

async function resolve(idOrSlug: string) {
  return (
    (await db.product.findUnique({
      where: { id: idOrSlug },
      include: { shop: true },
    })) ||
    (await db.product.findUnique({
      where: { slug: idOrSlug },
      include: { shop: true },
    }))
  )
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const product = await resolve(id)
  if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 })
  return NextResponse.json(normalizeProduct(product))
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const existing = await resolve(id)
  if (!existing) return NextResponse.json({ error: 'Product not found' }, { status: 404 })
  const body = await req.json()
  const data: any = {}
  for (const k of ['name', 'description', 'image', 'category', 'isActive', 'featured', 'shopId', 'seoTitle', 'seoDescription']) {
    if (k in body) data[k] = body[k]
  }
  if (body.price !== undefined) data.price = Number(body.price)
  if (body.compareAtPrice !== undefined)
    data.compareAtPrice = body.compareAtPrice ? Number(body.compareAtPrice) : null
  if (body.stock !== undefined) data.stock = Number(body.stock)
  if (body.rating !== undefined) data.rating = Number(body.rating)
  if (body.reviewsCount !== undefined) data.reviewsCount = Number(body.reviewsCount)
  if (Array.isArray(body.tags)) data.tags = JSON.stringify(body.tags)
  // Bulk tier pricing (Alibaba-style): [{qty: 3, price: 850}]
  if (Array.isArray(body.priceBreaks)) {
    data.priceBreaks = JSON.stringify(
      body.priceBreaks
        .filter((b: any) => Number(b?.qty) > 1 && Number(b?.price) > 0)
        .map((b: any) => ({ qty: Math.round(Number(b.qty)), price: Number(b.price) }))
    )
  }
  if (body.name && body.name !== existing.name) {
    const slug = body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    const conflict = await db.product.findUnique({ where: { slug } })
    if (!conflict) data.slug = slug
  }
  const updated = await db.product.update({
    where: { id: existing.id },
    data,
    include: { shop: true },
  })
  return NextResponse.json(normalizeProduct(updated))
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const existing = await resolve(id)
  if (!existing) return NextResponse.json({ error: 'Product not found' }, { status: 404 })
  await db.product.delete({ where: { id: existing.id } })
  return NextResponse.json({ ok: true })
}
