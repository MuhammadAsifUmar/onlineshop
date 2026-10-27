import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/stats — aggregated dashboard metrics
export async function GET() {
  const [orders, products, shops] = await Promise.all([
    db.order.findMany(),
    db.product.findMany(),
    db.shop.findMany(),
  ])

  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((s, o) => s + o.total, 0)

  const totalCustomers = new Set(orders.map((o) => o.customerEmail)).size

  // Revenue by shop — parse each order's items to attribute revenue per shop
  const shopRev = new Map<string, number>()
  for (const o of orders) {
    if (o.status === 'cancelled') continue
    try {
      const items = JSON.parse(o.itemsJson) as any[]
      for (const it of items) {
        shopRev.set(it.shopId, (shopRev.get(it.shopId) || 0) + it.price * it.qty)
      }
    } catch {
      /* ignore */
    }
  }
  const shopMap = new Map(shops.map((s) => [s.id, s]))
  const revenueByShop = shops
    .map((s) => ({
      shopId: s.id,
      shopName: s.name,
      color: s.color,
      revenue: Math.round(shopRev.get(s.id) || 0),
    }))
    .sort((a, b) => b.revenue - a.revenue)

  // Orders by status
  const statusCounts = new Map<string, number>()
  for (const o of orders) {
    statusCounts.set(o.status, (statusCounts.get(o.status) || 0) + 1)
  }
  const orderStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled']
  const ordersByStatus = orderStatuses.map((status) => ({
    status,
    count: statusCounts.get(status) || 0,
  }))

  // Revenue trend — last 7 days
  const days: { date: string; revenue: number }[] = []
  const now = new Date()
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(now.getDate() - i)
    d.setHours(0, 0, 0, 0)
    const next = new Date(d)
    next.setDate(d.getDate() + 1)
    const rev = orders
      .filter((o) => o.status !== 'cancelled' && new Date(o.createdAt) >= d && new Date(o.createdAt) < next)
      .reduce((s, o) => s + o.total, 0)
    days.push({ date: d.toISOString().slice(0, 10), revenue: Math.round(rev) })
  }

  // Top products by units sold
  const productCount = new Map<string, { name: string; count: number; image: string }>()
  for (const o of orders) {
    if (o.status === 'cancelled') continue
    try {
      const items = JSON.parse(o.itemsJson) as any[]
      for (const it of items) {
        const cur = productCount.get(it.productId)
        if (cur) cur.count += it.qty
        else productCount.set(it.productId, { name: it.name, count: it.qty, image: it.image })
      }
    } catch {
      /* ignore */
    }
  }
  const topProducts = Array.from(productCount.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)

  const recentOrders = orders
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, 5)
    .map((o) => ({ ...o, createdAt: o.createdAt.toISOString() }))

  return NextResponse.json({
    totalRevenue: Math.round(totalRevenue),
    totalOrders: orders.length,
    totalProducts: products.length,
    totalShops: shops.length,
    totalCustomers,
    revenueByShop,
    ordersByStatus,
    revenueTrend: days,
    topProducts,
    recentOrders,
  })
}
