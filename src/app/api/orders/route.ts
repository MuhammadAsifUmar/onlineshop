import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser, getCurrentShop } from '@/lib/auth/session'

// GET /api/orders — list orders.
//   super_admin → all orders (with optional status/shopId/search filters).
//   shop_admin  → only orders that include products from their own shop
//                 (matched against the itemsJson shopId fields + the primary shopId).
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const where: any = {}
  const status = searchParams.get('status')
  if (status && status !== 'all') where.status = status
  const shopId = searchParams.get('shopId')
  if (shopId) where.shopId = shopId
  const search = searchParams.get('search')
  if (search) {
    where.OR = [
      { orderNumber: { contains: search } },
      { customerName: { contains: search } },
      { customerEmail: { contains: search } },
    ]
  }

  // Seller scoping: a shop_admin must only ever see orders touching their shop.
  const me = await getCurrentUser()
  if (me?.role === 'shop_admin') {
    const shop = await getCurrentShop(me)
    if (!shop) return NextResponse.json([])
    // SQLite has no JSON filter, so we fetch orders and filter by itemsJson.
    const all = await db.order.findMany({ orderBy: { createdAt: 'desc' } })
    const mine = all.filter((o) => {
      if (o.shopId === shop.id) return true
      try {
        const items = JSON.parse(o.itemsJson || '[]')
        return Array.isArray(items) && items.some((i: any) => i.shopId === shop.id)
      } catch {
        return false
      }
    })
    return NextResponse.json(
      mine.map((o) => ({
        ...o,
        createdAt: o.createdAt.toISOString(),
        paymentConfirmedAt: o.paymentConfirmedAt ? o.paymentConfirmedAt.toISOString() : null,
      }))
    )
  }

  const orders = await db.order.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json(
    orders.map((o) => ({
      ...o,
      createdAt: o.createdAt.toISOString(),
      paymentConfirmedAt: o.paymentConfirmedAt ? o.paymentConfirmedAt.toISOString() : null,
    }))
  )
}

// POST /api/orders — create an order (storefront checkout)
export async function POST(req: NextRequest) {
  const body = await req.json()
  const { customerName, customerEmail, customerPhone, address, city, zip, notes, items, paymentMethod, discountCode, discountAmount } = body
  if (!customerName || !customerEmail || !address || !city || !zip || !Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }
  const subtotal = items.reduce((s: number, i: any) => s + i.price * i.qty, 0)
  const settings = await db.setting.findMany()
  const smap: Record<string, string> = {}
  for (const s of settings) smap[s.key] = s.value
  const flat = Number(smap.shippingFlatRate || '5.99')
  const freeThreshold = Number(smap.shippingFreeThreshold || '50')
  const shipping = subtotal >= freeThreshold ? 0 : flat

  // Apply discount (validate against the DB to prevent client-side tampering)
  let validatedDiscount = 0
  if (discountCode) {
    const discount = await db.discount.findUnique({
      where: { code: discountCode.toUpperCase().trim() },
    })
    if (discount && discount.isActive) {
      let amount = 0
      if (discount.type === 'percent') {
        amount = (subtotal * discount.value) / 100
        if (discount.maxDiscount && amount > discount.maxDiscount) {
          amount = discount.maxDiscount
        }
      } else {
        amount = discount.value
      }
      if (amount > subtotal) amount = subtotal
      validatedDiscount = Math.round(amount)

      // Increment the coupon's used count
      await db.discount.update({
        where: { id: discount.id },
        data: { usedCount: { increment: 1 } },
      }).catch(() => {})
    }
  }

  const total = Math.max(0, subtotal + shipping - validatedDiscount)

  // Determine primary shop: if all items belong to one shop, set shopId; otherwise null (multi-shop)
  const shopIds = new Set(items.map((i: any) => i.shopId))
  const primaryShopId = shopIds.size === 1 ? items[0].shopId : null

  const orderNumber = `MM-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1000)}`
  const order = await db.order.create({
    data: {
      orderNumber,
      customerName,
      customerEmail,
      customerPhone: customerPhone || '',
      address,
      city,
      zip,
      notes: notes || null,
      subtotal,
      shipping,
      total,
      status: 'pending',
      itemsJson: JSON.stringify(items),
      shopId: primaryShopId,
      discountCode: discountCode || null,
      discountAmount: validatedDiscount,
      // Payment always starts as "unpaid" — admin must manually confirm receipt
      // (applies to COD, JazzCash, Easypaisa, Raast, Bank Transfer, Stripe — all need manual verification)
      paymentStatus: 'unpaid',
      paymentMethod: paymentMethod || null,
    },
  })

  // Reduce product stock
  for (const item of items) {
    await db.product.update({
      where: { id: item.productId },
      data: { stock: { decrement: item.qty } },
    }).catch(() => {})
  }

  return NextResponse.json({ ...order, createdAt: order.createdAt.toISOString() }, { status: 201 })
}
