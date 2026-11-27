import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizeProduct } from '@/lib/api'

/**
 * GET /api/recommendations/[kind]
 *   kind = trending | foryou | nearyou | related
 *
 * Each kind returns a Product[] (normalized, with shop). Every kind degrades
 * gracefully to a sensible fallback when there isn't enough signal yet, so the
 * storefront always has something to show.
 *
 * Query params:
 *   sessionId — anonymous visitor id (for "for you" personalization)
 *   cityId    — visitor's selected city (for "near you" + city-tinted trending)
 *   productId — the product being viewed (for "related")
 *   limit     — max results (default 10)
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params
  const { searchParams } = new URL(req.url)
  const sessionId = searchParams.get('sessionId') || ''
  const cityId = searchParams.get('cityId') || ''
  const productId = searchParams.get('productId') || ''
  const limit = Math.min(Number(searchParams.get('limit') || '10'), 24)

  const baseInclude = { shop: true, brand: true, city: true } as const
  const active = { isActive: true, shop: { isActive: true } } as const

  // Helper: rank a set of candidate products by recent views.
  async function rankByViews(candidates: { id: string }[], windowDays = 14) {
    if (!candidates.length) return [] as any[]
    const since = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000)
    const views = await db.productView.findMany({
      where: { createdAt: { gte: since }, productId: { in: candidates.map((c) => c.id) } },
      select: { productId: true },
    })
    const counts = new Map<string, number>()
    views.forEach((v) => counts.set(v.productId, (counts.get(v.productId) || 0) + 1))
    return candidates
      .map((c) => ({ id: c.id, score: counts.get(c.id) || 0 }))
      .sort((a, b) => b.score - a.score)
      .map((c) => c.id)
  }

  /* --------------------------- TRENDING --------------------------- */
  // Most-viewed products in the last 7 days. If cityId is given, prefer products
  // in that city but keep national bestsellers as fallback.
  if (kind === 'trending') {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    const views = await db.productView.findMany({
      where: { createdAt: { gte: since } },
      select: { productId: true, cityId: true },
    })
    const counts = new Map<string, number>()
    views.forEach((v) => counts.set(v.productId, (counts.get(v.productId) || 0) + 1))
    const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0])

    let products: any[] = []
    if (ranked.length) {
      const ids = ranked.slice(0, limit * 2)
      products = await db.product.findMany({
        where: { id: { in: ids }, ...active },
        include: baseInclude,
      })
      products.sort((a, b) => ranked.indexOf(a.id) - ranked.indexOf(b.id))
    }
    // Fallback: top-rated + featured
    if (products.length < limit) {
      const have = new Set(products.map((p) => p.id))
      const more = await db.product.findMany({
        where: { ...active, id: { notIn: [...have] }, ...(cityId ? { cityId } : {}) },
        orderBy: [{ featured: 'desc' }, { rating: 'desc' }],
        take: limit - products.length,
        include: baseInclude,
      })
      products = [...products, ...more]
    }
    if (products.length < limit) {
      const have = new Set(products.map((p) => p.id))
      const more = await db.product.findMany({
        where: { ...active, id: { notIn: [...have] } },
        orderBy: [{ featured: 'desc' }, { rating: 'desc' }],
        take: limit - products.length,
        include: baseInclude,
      })
      products = [...products, ...more]
    }
    return NextResponse.json(products.slice(0, limit).map(normalizeProduct))
  }

  /* --------------------------- FOR YOU --------------------------- */
  // Content-based: look at what categories/brands/shops this visitor has viewed,
  // then surface products from those interests they haven't seen yet.
  if (kind === 'foryou') {
    let seen: string[] = []
    let interests: { categories: Set<string>; brandIds: Set<string>; shopIds: Set<string> } = {
      categories: new Set(),
      brandIds: new Set(),
      shopIds: new Set(),
    }

    if (sessionId) {
      const recentViews = await db.productView.findMany({
        where: { sessionId },
        orderBy: { createdAt: 'desc' },
        take: 30,
        select: { productId: true },
      })
      seen = recentViews.map((v) => v.productId)
      if (seen.length) {
        const viewed = await db.product.findMany({
          where: { id: { in: seen } },
          select: { category: true, brandId: true, shopId: true },
        })
        viewed.forEach((p) => {
          if (p.category) interests.categories.add(p.category)
          if (p.brandId) interests.brandIds.add(p.brandId)
          interests.shopIds.add(p.shopId)
        })
      }
    }

    let products: any[] = []
    if (interests.categories.size || interests.brandIds.size || interests.shopIds.size) {
      const orClauses: any[] = []
      if (interests.categories.size) orClauses.push({ category: { in: [...interests.categories] } })
      if (interests.brandIds.size) orClauses.push({ brandId: { in: [...interests.brandIds] } })
      if (interests.shopIds.size) orClauses.push({ shopId: { in: [...interests.shopIds] } })

      products = await db.product.findMany({
        where: {
          ...active,
          id: { notIn: seen },
          OR: orClauses,
        },
        orderBy: [{ rating: 'desc' }, { featured: 'desc' }],
        take: limit * 2,
        include: baseInclude,
      })
      // Re-rank by recent views across the marketplace.
      const order = await rankByViews(products, 14)
      products.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
    }

    // Not enough signal -> fall back to trending/popular.
    if (products.length < limit) {
      const have = new Set(products.map((p) => p.id))
      const more = await db.product.findMany({
        where: { ...active, id: { notIn: [...have, ...seen] } },
        orderBy: [{ featured: 'desc' }, { rating: 'desc' }],
        take: limit - products.length,
        include: baseInclude,
      })
      products = [...products, ...more]
    }
    return NextResponse.json(products.slice(0, limit).map(normalizeProduct))
  }

  /* --------------------------- NEAR YOU --------------------------- */
  // Products sourced/available in the visitor's selected city, ranked by
  // recent views then rating. Falls back to trending when no city chosen or
  // too few local results.
  if (kind === 'nearyou') {
    let products: any[] = []
    if (cityId) {
      const local = await db.product.findMany({
        where: { ...active, cityId },
        orderBy: [{ featured: 'desc' }, { rating: 'desc' }],
        take: limit * 2,
        include: baseInclude,
      })
      const order = await rankByViews(local, 14)
      products = [...local].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
    }
    if (products.length < limit) {
      const have = new Set(products.map((p) => p.id))
      const more = await db.product.findMany({
        where: { ...active, id: { notIn: [...have] } },
        orderBy: [{ featured: 'desc' }, { rating: 'desc' }],
        take: limit - products.length,
        include: baseInclude,
      })
      products = [...products, ...more]
    }
    return NextResponse.json(products.slice(0, limit).map(normalizeProduct))
  }

  /* --------------------------- RELATED --------------------------- */
  // For a given product: same category, same brand, same shop, and co-viewed
  // items (products other viewers also looked at). Excludes itself.
  if (kind === 'related') {
    if (!productId) return NextResponse.json([])
    const seed = await db.product.findUnique({
      where: { id: productId },
      select: { category: true, brandId: true, shopId: true },
    })
    if (!seed) return NextResponse.json([])

    // Co-viewed: other products viewed by sessions that also viewed this one.
    const coViewSessions = await db.productView.findMany({
      where: { productId },
      select: { sessionId: true },
      take: 200,
    })
    const sessionIds = [...new Set(coViewSessions.map((s) => s.sessionId))]
    let coViewedIds: string[] = []
    if (sessionIds.length) {
      const co = await db.productView.findMany({
        where: { sessionId: { in: sessionIds }, productId: { not: productId } },
        select: { productId: true },
        take: 400,
      })
      const coCounts = new Map<string, number>()
      co.forEach((c) => coCounts.set(c.productId, (coCounts.get(c.productId) || 0) + 1))
      coViewedIds = [...coCounts.entries()].sort((a, b) => b[1] - a[1]).map((e) => e[0])
    }

    const orClauses: any[] = []
    if (seed.category) orClauses.push({ category: seed.category })
    if (seed.brandId) orClauses.push({ brandId: seed.brandId })
    orClauses.push({ shopId: seed.shopId })

    const similar = await db.product.findMany({
      where: { ...active, id: { not: productId }, OR: orClauses },
      take: limit * 2,
      include: baseInclude,
    })

    // Merge: co-viewed first (strongest signal), then similar.
    const merged: any[] = []
    const seen = new Set<string>()
    for (const id of coViewedIds) {
      const p = similar.find((s) => s.id === id)
      if (p && !seen.has(id)) {
        merged.push(p)
        seen.add(id)
      }
    }
    for (const p of similar) {
      if (!seen.has(p.id)) {
        merged.push(p)
        seen.add(p.id)
      }
    }
    return NextResponse.json(merged.slice(0, limit).map(normalizeProduct))
  }

  return NextResponse.json({ error: 'Unknown recommendation kind' }, { status: 400 })
}
