import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

/**
 * GET /api/orders/track?orderNumber=MM-XXX
 * Public endpoint (no auth) — customers look up their order by number.
 * Returns limited public info: orderNumber, status, items (name/qty/image/shopName),
 * createdAt, and shipping address (city only for privacy).
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const orderNumber = searchParams.get('orderNumber')?.trim()
  if (!orderNumber) {
    return NextResponse.json({ error: 'orderNumber is required' }, { status: 400 })
  }

  const order = await db.order.findUnique({
    where: { orderNumber },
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
