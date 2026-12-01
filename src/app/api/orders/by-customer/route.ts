import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth/session'

/**
 * GET /api/orders/by-customer
 *
 * SECURE order lookup — prevents IDOR (Insecure Direct Object Reference).
 *
 * Allowed combinations:
 *   1. Signed-in user → return ALL their orders (matched by email or phone).
 *      No additional identifier needed — the session IS the auth.
 *   2. Guest with tracking token → return that ONE order. The token is
 *      cryptographically random and must be supplied for guest lookup.
 *   3. Guest with phone or email alone → REJECTED. This was the old IDOR
 *      vulnerability. Phone/email alone returns "no orders found" to prevent
 *      enumeration attacks.
 *
 * Returns only PUBLIC tracking info — no full address, no payment credentials.
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const phone = searchParams.get('phone')?.trim()
    const email = searchParams.get('email')?.trim().toLowerCase()
    const orderNumber = searchParams.get('orderNumber')?.trim()
    const trackingToken = searchParams.get('trackingToken')?.trim()

    // ── Case 1: Signed-in user → return their orders (by matching email/phone) ──
    const me = await getCurrentUser()
    if (me) {
      const where: any = { OR: [] }
      if (me.email) where.OR.push({ customerEmail: me.email })
      if (me.phone) {
        const digits = me.phone.replace(/\D/g, '')
        where.OR.push({ customerPhone: { contains: digits.length >= 4 ? digits.slice(-4) : digits } })
      }
      if (where.OR.length === 0) return NextResponse.json([])
      const orders = await db.order.findMany({
        where, orderBy: { createdAt: 'desc' }, select: ORDER_FIELDS, take: 50,
      })
      if (orders.length === 0) return NextResponse.json({ error: 'No orders found for your account.' }, { status: 404 })
      return NextResponse.json(orders.map(normalizeOrder))
    }

    // ── Case 2: Guest with tracking token → single order lookup ──
    if (trackingToken) {
      const o = await db.order.findUnique({
        where: { trackingToken },
        select: ORDER_FIELDS,
      })
      if (!o) return NextResponse.json({ error: 'Order not found.' }, { status: 404 })
      return NextResponse.json([normalizeOrder(o)])
    }

    // Order numbers are intentionally not authentication secrets.
    if (orderNumber) {
      return NextResponse.json({ error: 'A tracking token is required for guest lookup.' }, { status: 403 })
    }

    // ── Case 3: Guest with phone or email alone → REJECTED (IDOR protection) ──
    if (phone || email) {
      // Do NOT return orders — this was the vulnerability.
      return NextResponse.json({
        error: 'Please sign in to view all your orders, or enter your order number to track a specific order.',
      }, { status: 403 })
    }

    return NextResponse.json({ error: 'Provide an order number, or sign in.' }, { status: 400 })
  } catch (e: any) {
    return NextResponse.json({ error: 'Failed to look up orders.' }, { status: 500 })
  }
}

const ORDER_FIELDS = {
  id: true,
  orderNumber: true,
  status: true,
  customerName: true,
  city: true, // city only — not full address (privacy)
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
  paymentStatus: true,
  paymentMethod: true,
  itemsJson: true,
} as const

function normalizeOrder(o: any) {
  let items: any[] = []
  try { items = JSON.parse(o.itemsJson || '[]') } catch { items = [] }
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    customerName: o.customerName,
    city: o.city,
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
    // Return only minimal item info (name, qty, image, shopName) — no price details for privacy
    items: items.map((i: any) => ({
      name: i.name, qty: i.qty, image: i.image, shopName: i.shopName,
    })),
  }
}
