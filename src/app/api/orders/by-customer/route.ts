import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

/**
 * GET /api/orders/by-customer?phone=...  OR  ?email=...  OR  ?orderNumber=...
 * Public (no auth) — a guest or signed-in customer looks up ALL their orders
 * by phone number OR email OR a single order by order number. Returns public
 * tracking info (status, items, total, city) for each matching order.
 *
 * This powers the unified /track page: the customer types their phone number
 * (most memorable in Pakistan) and sees every order they've placed.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const phone = searchParams.get('phone')?.trim()
  const email = searchParams.get('email')?.trim().toLowerCase()
  const orderNumber = searchParams.get('orderNumber')?.trim()

  if (!phone && !email && !orderNumber) {
    return NextResponse.json({ error: 'Provide a phone number, email, or order number.' }, { status: 400 })
  }

  // Single order by order number → return as a one-item array for the same UI.
  if (orderNumber) {
    const o = await db.order.findUnique({
      where: { orderNumber },
      select: ORDER_FIELDS,
    })
    if (!o) return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
    return NextResponse.json([normalizeOrder(o)])
  }

  // Match by phone OR email. Phone matching is lenient across formats
  // (03XX-XXXXXXX vs 03XXXXXXXXX vs +92 300 1234567) — we fetch all orders and
  // filter in JS so the dash/space/country-code differences don't break the
  // match. This is fine because a single customer rarely has hundreds of orders.
  let orders: any[] = []
  if (email && !phone) {
    // Email-only lookup can use a DB index.
    orders = await db.order.findMany({
      where: { customerEmail: email },
      orderBy: { createdAt: 'desc' },
      select: ORDER_FIELDS,
      take: 50,
    })
  } else if (phone) {
    // Phone lookup: fetch a wider set and filter in JS by digits-only match.
    const digits = phone.replace(/\D/g, '')
    const all = await db.order.findMany({
      where: { customerPhone: { contains: digits.length >= 4 ? digits.slice(-4) : digits } },
      orderBy: { createdAt: 'desc' },
      select: ORDER_FIELDS,
      take: 200,
    })
    // Exact-ish match: the stored phone's digits must contain the query digits
    // (or vice versa) — covers country-code differences + dash/space formats.
    orders = all.filter((o) => {
      const storedDigits = (o.customerPhone || '').replace(/\D/g, '')
      return storedDigits.includes(digits) || digits.includes(storedDigits.slice(-7))
    })
    // Also include email matches if both were provided.
    if (email) {
      const byEmail = await db.order.findMany({
        where: { customerEmail: email },
        orderBy: { createdAt: 'desc' },
        select: ORDER_FIELDS,
        take: 50,
      })
      const seen = new Set(orders.map((o) => o.id))
      for (const o of byEmail) if (!seen.has(o.id)) orders.push(o)
      orders.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    }
  }

  if (orders.length === 0) {
    return NextResponse.json({ error: 'No orders found for that phone number or email.' }, { status: 404 })
  }

  return NextResponse.json(orders.map(normalizeOrder))
}

const ORDER_FIELDS = {
  id: true,
  orderNumber: true,
  status: true,
  customerName: true,
  customerPhone: true,
  customerEmail: true,
  city: true,
  address: true,
  total: true,
  subtotal: true,
  shipping: true,
  discountAmount: true,
  createdAt: true,
  shippedAt: true,
  deliveredAt: true,
  deliveryDays: true,
  trackingNumber: true,
  courierSlug: true,
  itemsJson: true,
  paymentStatus: true,
  paymentMethod: true,
} as const

function normalizeOrder(o: any) {
  let items: any[] = []
  try { items = JSON.parse(o.itemsJson || '[]') } catch { items = [] }
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    customerEmail: o.customerEmail,
    city: o.city,
    address: o.address,
    total: o.total,
    subtotal: o.subtotal,
    shipping: o.shipping,
    discountAmount: o.discountAmount || 0,
    createdAt: o.createdAt instanceof Date ? o.createdAt.toISOString() : String(o.createdAt),
    shippedAt: o.shippedAt ? o.shippedAt.toISOString() : null,
    deliveredAt: o.deliveredAt ? o.deliveredAt.toISOString() : null,
    deliveryDays: o.deliveryDays ?? null,
    trackingNumber: o.trackingNumber ?? null,
    courierSlug: o.courierSlug ?? null,
    paymentStatus: o.paymentStatus,
    paymentMethod: o.paymentMethod,
    items: items.map((i: any) => ({
      name: i.name, qty: i.qty, price: i.price, image: i.image, shopName: i.shopName, shopId: i.shopId, productId: i.productId,
    })),
  }
}
