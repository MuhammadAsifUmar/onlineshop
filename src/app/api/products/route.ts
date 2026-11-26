import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizeProduct } from '@/lib/api'

// GET /api/products — list products with filters
// Query params: shopId, shop (slug), category, search, featured, active, limit, sort
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const where: any = {}

  const shopSlug = searchParams.get('shop')
  const shopId = searchParams.get('shopId')
  if (shopSlug) {
    const shop = await db.shop.findUnique({ where: { slug: shopSlug } })
    if (shop) where.shopId = shop.id
    else return NextResponse.json([])
  } else if (shopId) {
    where.shopId = shopId
  }

  const category = searchParams.get('category')
  if (category) where.category = category

  const search = searchParams.get('search')
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { description: { contains: search } },
    ]
  }

  const featured = searchParams.get('featured')
  if (featured === 'true') where.featured = true

  const active = searchParams.get('active')
  // storefront defaults to active only; admin can request all
  if (active === 'all') {
    /* no filter */
  } else if (active === 'false') {
    where.isActive = false
  } else {
    where.isActive = true
  }

  const limit = Number(searchParams.get('limit') || '0')

  const sort = searchParams.get('sort') || 'newest'
  let orderBy: any = { createdAt: 'desc' }
  if (sort === 'price-asc') orderBy = { price: 'asc' }
  else if (sort === 'price-desc') orderBy = { price: 'desc' }
  else if (sort === 'rating') orderBy = { rating: 'desc' }
  else if (sort === 'name') orderBy = { name: 'asc' }

  let products = await db.product.findMany({
    where,
    orderBy,
    include: { shop: true },
    ...(limit ? { take: limit } : {}),
  })

  return NextResponse.json(products.map(normalizeProduct))
}

// POST /api/products — create a product (admin)
export async function POST(req: NextRequest) {
  const body = await req.json()
  const { name, description, price, shopId } = body
  if (!name || !description || price === undefined || !shopId) {
    return NextResponse.json(
      { error: 'Name, description, price and shopId are required' },
      { status: 400 }
    )
  }
  const slug =
    body.slug ||
    name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
  const existing = await db.product.findUnique({ where: { slug } })
  const finalSlug = existing ? `${slug}-${Date.now().toString(36).slice(-4)}` : slug

  const tags = Array.isArray(body.tags) ? body.tags : []
  // Bulk tier pricing: [{qty: 3, price: 850}] → stored as JSON string
  const priceBreaks = Array.isArray(body.priceBreaks)
    ? JSON.stringify(
        body.priceBreaks
          .filter((b: any) => Number(b?.qty) > 1 && Number(b?.price) > 0)
          .map((b: any) => ({ qty: Math.round(Number(b.qty)), price: Number(b.price) }))
      )
    : '[]'
  const product = await db.product.create({
    data: {
      name,
      slug: finalSlug,
      description,
      price: Number(price),
      compareAtPrice: body.compareAtPrice ? Number(body.compareAtPrice) : null,
      image: body.image || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
      stock: Number(body.stock || 0),
      category: body.category || null,
      tags: JSON.stringify(tags),
      priceBreaks,
      rating: Number(body.rating || 4.5),
      reviewsCount: Number(body.reviewsCount || 0),
      isActive: body.isActive ?? true,
      featured: !!body.featured,
      shopId,
      seoTitle: body.seoTitle || null,
      seoDescription: body.seoDescription || null,
    },
    include: { shop: true },
  })
  return NextResponse.json(normalizeProduct(product), { status: 201 })
}
