import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

// POST /api/seed — insert demo orders so the admin dashboard has data to show.
// This does NOT wipe the shops/products; it only adds sample orders.
export async function POST() {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const products = await db.product.findMany({ include: { shop: true }, take: 12 })
  if (products.length === 0) {
    return NextResponse.json({ error: 'No products found. Run prisma/seed.js first.' }, { status: 400 })
  }

  const cities = [
    { name: 'Alice Johnson', email: 'alice@example.com', phone: '555-0101', address: '12 Oak St', city: 'Portland', zip: '97001' },
    { name: 'Brian Lee', email: 'brian@example.com', phone: '555-0102', address: '88 Maple Ave', city: 'Seattle', zip: '98101' },
    { name: 'Carla Mendez', email: 'carla@example.com', phone: '555-0103', address: '5 Pine Rd', city: 'Austin', zip: '73301' },
    { name: 'David Kim', email: 'david@example.com', phone: '555-0104', address: '240 Birch Ln', city: 'Denver', zip: '80201' },
    { name: 'Emma Wilson', email: 'emma@example.com', phone: '555-0105', address: '67 Cedar Ct', city: 'Chicago', zip: '60601' },
    { name: 'Frank Moore', email: 'frank@example.com', phone: '555-0106', address: '9 Spruce Way', city: 'Boston', zip: '02101' },
    { name: 'Grace Patel', email: 'grace@example.com', phone: '555-0107', address: '31 Willow Dr', city: 'Miami', zip: '33101' },
  ]
  const statuses = ['pending', 'processing', 'shipped', 'delivered', 'delivered', 'delivered']

  const now = new Date()
  let created = 0
  for (let i = 0; i < 14; i++) {
    const customer = cities[i % cities.length]
    // 1-3 items per order
    const numItems = 1 + (i % 3)
    const picks = [...products].sort(() => Math.random() - 0.5).slice(0, numItems)
    const items = picks.map((p) => ({
      productId: p.id,
      name: p.name,
      image: p.image,
      price: p.price,
      qty: 1 + (Math.floor(Math.random() * 2)),
      shopId: p.shopId,
      shopName: p.shop.name,
    }))
    const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0)
    const shipping = subtotal >= 50 ? 0 : 5.99
    const total = subtotal + shipping
    const status = statuses[i % statuses.length]
    const createdAt = new Date(now.getTime() - (i * 18 * 60 * 60 * 1000)) // ~18h apart
    const shopIds = new Set(items.map((it) => it.shopId))
    const shopId = shopIds.size === 1 ? items[0].shopId : null
    const orderNumber = `MM-${createdAt.getTime().toString(36).toUpperCase()}-${i}`
    await db.order.create({
      data: {
        orderNumber,
        customerName: customer.name,
        customerEmail: customer.email,
        customerPhone: customer.phone,
        address: customer.address,
        city: customer.city,
        zip: customer.zip,
        notes: i % 3 === 0 ? 'Leave at front door' : null,
        subtotal,
        shipping,
        total,
        status,
        itemsJson: JSON.stringify(items),
        shopId,
        createdAt,
      },
    })
    created++
  }
  return NextResponse.json({ ok: true, created })
}
