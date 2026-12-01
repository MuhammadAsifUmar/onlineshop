import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { normalizeProduct } from '@/lib/api'
import { getCurrentUser, getCurrentShop } from '@/lib/auth/session'

/**
 * GET /api/products/scan?code=<barcode or slug or id>
 * Looks up a product by barcode, slug, or id. Used by the admin/seller
 * scanner (camera + BarcodeDetector, or manual code entry) for instant
 * stock adjustment, price update, or invoice printing.
 *
 * Returns the full product (with shop) if found, scoped so a shop_admin
 * can only scan their own products.
 */
export async function GET(req: NextRequest) {
  try {
    const code = new URL(req.url).searchParams.get('code')?.trim()
    if (!code) return NextResponse.json({ error: 'code is required' }, { status: 400 })

    // Try: id → slug → barcode field (not yet in schema; fallback to name contains).
    let product = await db.product.findUnique({
      where: { id: code },
      include: { shop: true, brand: true, city: true },
    })
    if (!product) {
      product = await db.product.findUnique({
        where: { slug: code },
        include: { shop: true, brand: true, city: true },
      })
    }
    if (!product) {
      // Last resort: name contains (handy when scanning a typed code)
      product = await db.product.findFirst({
        where: { name: { contains: code } },
        include: { shop: true, brand: true, city: true },
      })
    }
    if (!product) return NextResponse.json({ error: 'No product found for that code' }, { status: 404 })

    // Scope: a shop_admin can only scan their own products.
    const me = await getCurrentUser()
    if (me?.role === 'shop_admin') {
      const shop = await getCurrentShop(me)
      if (shop && product.shopId !== shop.id) {
        return NextResponse.json({ error: 'This product belongs to another shop' }, { status: 403 })
      }
    }

    return NextResponse.json(normalizeProduct(product))
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}

/**
 * PATCH /api/products/scan?code=<...>  — quick stock + price update from the scanner.
 * Body: { stock?: number, price?: number, compareAtPrice?: number }
 * A shop_admin can only patch their own products.
 */
export async function PATCH(req: NextRequest) {
  try {
    const code = new URL(req.url).searchParams.get('code')?.trim()
    if (!code) return NextResponse.json({ error: 'code is required' }, { status: 400 })

    // ── AUTH: require authentication — no anonymous stock/price updates ──
    const me = await getCurrentUser()
    if (!me) {
      if (process.env.NODE_ENV === 'production' && process.env.ENABLE_DEMO_MODE !== 'true') {
        return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
      }
    }
    // Customers cannot use the scanner.
    if (me && me.role !== 'super_admin' && me.role !== 'shop_admin') {
      return NextResponse.json({ error: 'Only sellers and admins can update products' }, { status: 403 })
    }

    let product = await db.product.findUnique({
      where: { id: code },
      include: { shop: true },
    })
    if (!product) product = await db.product.findUnique({ where: { slug: code }, include: { shop: true } })
    if (!product) return NextResponse.json({ error: 'No product found' }, { status: 404 })

    // Scope check: sellers can only patch their own products.
    if (me?.role === 'shop_admin') {
      const shop = await getCurrentShop(me)
      if (shop && product.shopId !== shop.id) {
        return NextResponse.json({ error: 'This product belongs to another shop' }, { status: 403 })
      }
    }

    const body = await req.json()
    const data: any = {}
    if (body.stock !== undefined) data.stock = Math.max(0, Math.round(Number(body.stock) || 0))
    if (body.price !== undefined) data.price = Number(body.price)
    if (body.compareAtPrice !== undefined) data.compareAtPrice = body.compareAtPrice ? Number(body.compareAtPrice) : null

    const updated = await db.product.update({ where: { id: product.id }, data, include: { shop: true, brand: true, city: true } })
    return NextResponse.json(normalizeProduct(updated))
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 })
  }
}
