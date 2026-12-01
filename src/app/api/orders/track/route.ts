import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

/**
 * GET /api/orders/track?trackingToken=<secret>
 * Public endpoint (no auth) — guests look up an order with the
 * cryptographically random token returned once at checkout.
 * Returns limited public info: orderNumber, status, items (name/qty/image/shopName),
 * createdAt, and shipping address (city only for privacy).
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const trackingToken = searchParams.get('trackingToken')?.trim()
  if (!trackingToken || !/^[a-f0-9]{32}$/i.test(trackingToken)) {
    return NextResponse.json({ error: 'A valid tracking token is required' }, { status: 400 })
  }

  const order = await db.order.findUnique({
    where: { trackingToken },
    select: {
      orderNumber: true,
      status: true,
      customerName: true,
      city: true,
      total: true,
      createdAt: true,
      itemsJson: true,
    },
  })

  if (!order) {
    return NextResponse.json({ error: 'Order not found. Check your order number and try again.' }, { status: 404 })
  }

  let items: any[] = []
  try {
    items = JSON.parse(order.itemsJson || '[]')
  } catch {
    items = []
  }

  return NextResponse.json({
    orderNumber: order.orderNumber,
    status: order.status,
    customerName: order.customerName,
    city: order.city,
    total: order.total,
    createdAt: order.createdAt instanceof Date ? order.createdAt.toISOString() : String(order.createdAt),
    items: items.map((i: any) => ({
      name: i.name,
      qty: i.qty,
      image: i.image,
      shopName: i.shopName,
      // Do NOT expose per-item price publicly (privacy — only the total is shown)
    })),
  })
}
