import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizeProduct } from '@/lib/api'
import { getCurrentUser, getCurrentShop } from '@/lib/auth/session'

/**
 * GET /api/products — list products with advanced marketplace filters.
 *
 * Query params:
 *   shopId, shop (slug), category, search, featured,
 *   active (all|true|false — storefront defaults to true),
 *   freeShipping (true), cityId, areaId, priceMin, priceMax,
 *   brandId, ratingMin, discount (true — has compareAtPrice), inStock (true),
 *   tags (comma list), sort (newest|price-asc|price-desc|rating|name|popular),
 *   limit, exclude (id — used by "related" feeds)
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const where: any = {}

  // Shop scoping for shop_admin sellers — ONLY when the admin panel asks for
  // all products (active=all). The storefront (default active=true) must ALWAYS
  // show the common marketplace (all shops' products), regardless of who is
  // signed in. A signed-in seller browsing the storefront should see the full
  // marketplace, not just their own shop.
  const active = searchParams.get('active')
  const isAdminContext = active === 'all' || active === 'false'
  const me = isAdminContext ? await getCurrentUser() : null
  let sellerShopId: string | null = null
  if (me?.role === 'shop_admin' && isAdminContext) {
    const shop = await getCurrentShop(me)
    sellerShopId = shop?.id ?? '__none__'
  }

  const shopSlug = searchParams.get('shop')
  const shopIdParam = searchParams.get('shopId')
  if (sellerShopId) {
    // Admin panel: a shop_admin only ever sees their own products.
    where.shopId = sellerShopId
  } else if (shopSlug) {
    // Storefront: browsing a specific shop.
    const shop = await db.shop.findUnique({ where: { slug: shopSlug } })
    if (shop) where.shopId = shop.id
    else return NextResponse.json([])
  } else if (shopIdParam) {
    where.shopId = shopIdParam
  }
  // Otherwise (storefront, no shop filter) → show ALL shops' products (common marketplace).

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

  // Storefront never sees platform-blocked products.
  if (!me || me.role !== 'super_admin') {
    where.blocked = false
  }

  // Active filter: storefront defaults to active-only. Admin (active=all) sees all.
  if (active === 'all') {
    /* no filter — sellers + super admin can see inactive too */
  } else if (active === 'false') {
    where.isActive = false
  } else {
    where.isActive = true
  }

  // Free shipping filter
  if (searchParams.get('freeShipping') === 'true') where.freeShipping = true

  // City / area filter. Area filter resolves to its city and matches product.cityId
  // (products default to their shop's city, so this surfaces "near you").
  const cityId = searchParams.get('cityId')
  const areaId = searchParams.get('areaId')
  if (areaId) {
    const area = await db.area.findUnique({ where: { id: areaId } })
    if (area) where.cityId = area.cityId
    else return NextResponse.json([])
  } else if (cityId) {
    where.cityId = cityId
  }

  // Price range
  const priceMin = Number(searchParams.get('priceMin') || '0')
  const priceMax = Number(searchParams.get('priceMax') || '0')
  if (priceMin > 0 || priceMax > 0) {
    where.price = {}
    if (priceMin > 0) where.price.gte = priceMin
    if (priceMax > 0) where.price.lte = priceMax
  }

  // Brand
  const brandId = searchParams.get('brandId')
  if (brandId) where.brandId = brandId

  // Minimum rating
  const ratingMin = Number(searchParams.get('ratingMin') || '0')
  if (ratingMin > 0) where.rating = { gte: ratingMin }

  // On discount (has a compareAtPrice higher than price)
  if (searchParams.get('discount') === 'true') {
    where.compareAtPrice = { gt: 0 }
  }

  // In stock
  if (searchParams.get('inStock') === 'true') where.stock = { gt: 0 }

  // Tags (comma list — product must contain ANY of them; tags stored JSON)
  const tagsParam = searchParams.get('tags')
  if (tagsParam) {
    const tagList = tagsParam.split(',').map((t) => t.trim()).filter(Boolean)
    if (tagList.length) {
      // SQLite has no JSON contains — fall back to OR of string-contains.
      where.AND = [
        ...(where.AND || []),
        { OR: tagList.map((t) => ({ tags: { contains: t } })) },
      ]
    }
  }

  // Exclude (for "related" feeds)
  const exclude = searchParams.get('exclude')
  if (exclude) where.id = { not: exclude }

  const limit = Math.min(Number(searchParams.get('limit') || '0'), 200) // cap at 200
  const offset = Math.max(0, Number(searchParams.get('offset') || '0'))
  const sort = searchParams.get('sort') || 'newest'

  let orderBy: any = { createdAt: 'desc' }
  if (sort === 'price-asc') orderBy = { price: 'asc' }
  else if (sort === 'price-desc') orderBy = { price: 'desc' }
  else if (sort === 'rating') orderBy = { rating: 'desc' }
  else if (sort === 'name') orderBy = { name: 'asc' }

  let products
  if (sort === 'popular') {
    // Order by recent view count — "trending". Falls back to rating then recency.
    const rows = await db.productView.findMany({
      where: { createdAt: { gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000) } },
      select: { productId: true },
    })
    const counts = new Map<string, number>()
    rows.forEach((r) => counts.set(r.productId, (counts.get(r.productId) || 0) + 1))
    products = await db.product.findMany({
      where,
      include: { shop: true, brand: true, city: true },
      ...(limit ? { take: limit } : {}),
      ...(offset ? { skip: offset } : {}),
    })
    products.sort((a, b) => {
      const ca = counts.get(a.id) || 0
      const cb = counts.get(b.id) || 0
      if (cb !== ca) return cb - ca
      return b.rating - a.rating
    })
  } else {
    products = await db.product.findMany({
      where,
      orderBy,
      include: { shop: true, brand: true, city: true },
      ...(limit ? { take: limit } : {}),
      ...(offset ? { skip: offset } : {}),
    })
  }

  return NextResponse.json(products.map(normalizeProduct))
}

/**
 * POST /api/products — create a product.
 *   super_admin → can create in any shop (shopId required in body).
 *   shop_admin  → creates in their OWN shop only (shopId is forced to their shop).
 */
export async function POST(req: NextRequest) {
  try {
    const me = await getCurrentUser()
    let shopId: string | undefined

    // ── AUTH: require authenticated seller or super admin ──
    if (!me) {
      // In production: deny. In dev with ENABLE_DEMO_MODE: allow.
      if (process.env.NODE_ENV === 'production' && process.env.ENABLE_DEMO_MODE !== 'true') {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
      }
    }

    if (me?.role === 'shop_admin') {
      const shop = await getCurrentShop(me)
      if (!shop) return NextResponse.json({ error: 'You do not own a shop yet' }, { status: 403 })
      shopId = shop.id
    } else if (me?.role === 'super_admin') {
      shopId = String((await req.clone().json()).shopId || '')
      if (!shopId)
        return NextResponse.json({ error: 'shopId is required' }, { status: 400 })
    } else if (me) {
      // Authenticated customer or other role → denied
      return NextResponse.json({ error: 'Only sellers and admins can create products' }, { status: 403 })
    }
    // If me is null (dev/demo mode), shopId comes from the body below.

    const body = await req.json()
    const { name, description, price } = body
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
    const priceBreaks = Array.isArray(body.priceBreaks)
      ? JSON.stringify(
          body.priceBreaks
            .filter((b: any) => Number(b?.qty) > 1 && Number(b?.price) > 0)
            .map((b: any) => ({ qty: Math.round(Number(b.qty)), price: Number(b.price) }))
        )
      : '[]'
    // Product image gallery (up to 8 URLs) + optional product video (YouTube/Vimeo/self-hosted).
    const imagesArr = Array.isArray(body.images)
      ? body.images.filter((u: any) => typeof u === 'string').slice(0, 8)
      : []

    // Default the product's city to the shop's city when not specified.
    let cityId = body.cityId || null
    if (!cityId) {
      const shop = await db.shop.findUnique({ where: { id: shopId }, select: { cityId: true } })
      cityId = shop?.cityId ?? null
    }

    // Only super admins can set pinned/blocked (platform control). Sellers can't.
    const isSuper = me?.role === 'super_admin'

    const product = await db.product.create({
      data: {
        name,
        slug: finalSlug,
        description,
        price: Number(price),
        compareAtPrice: body.compareAtPrice ? Number(body.compareAtPrice) : null,
        image: body.image || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80',
        images: JSON.stringify(imagesArr),
        videoUrl: body.videoUrl || null,
        stock: Number(body.stock || 0),
        category: body.category || null,
        tags: JSON.stringify(tags),
        priceBreaks,
        rating: Number(body.rating || 4.5),
        reviewsCount: Number(body.reviewsCount || 0),
        isActive: body.isActive ?? true,
        featured: !!body.featured,
        pinned: isSuper ? !!body.pinned : false,
        blocked: false,
        shopId,
        brandId: body.brandId || null,
        freeShipping: !!body.freeShipping,
        cityId,
        seoTitle: body.seoTitle || null,
        seoDescription: body.seoDescription || null,
      },
      include: { shop: true, brand: true, city: true },
    })
    return NextResponse.json(normalizeProduct(product), { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
