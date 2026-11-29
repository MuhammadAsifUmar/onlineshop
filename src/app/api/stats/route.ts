import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser, getCurrentShop } from '@/lib/auth/session'

// GET /api/stats — aggregated dashboard metrics
//
// IMPORTANT: "Revenue" only counts orders whose payment has been confirmed by the
// admin (paymentStatus = 'received'). This applies to ALL payment methods — COD,
// JazzCash, Easypaisa, Raast, Bank Transfer, Stripe — because the admin must
// manually verify the money actually arrived (COD collected by rider, transfer
// received in account, etc.) before it counts as real revenue.
//
// SCOPING:
//   super_admin → sees the whole platform's stats.
//   shop_admin  → sees ONLY their own shop's orders, products, and revenue.
//                 Orders are matched if ANY item in the order belongs to their shop.
//
// "Pending payments" = orders placed but not yet confirmed (paymentStatus = 'unpaid').
export async function GET() {
  const me = await getCurrentUser()
  let shopFilter: string | null = null
  if (me?.role === 'shop_admin') {
    const shop = await getCurrentShop(me)
    shopFilter = shop?.id ?? '__none__' // '__none__' = no shop → empty results
  }

  // Fetch ALL orders (we filter in JS because SQLite can't JSON-query itemsJson).
  const allOrders = await db.order.findMany()
  // Filter orders to the seller's shop: an order belongs to the seller if the
  // primary shopId matches OR any item in itemsJson has their shopId.
  const orders = shopFilter
    ? allOrders.filter((o) => {
        if (o.shopId === shopFilter) return true
        try {
          const items = JSON.parse(o.itemsJson) as any[]
          return Array.isArray(items) && items.some((it) => it.shopId === shopFilter)
        } catch {
          return false
        }
      })
    : allOrders

  const [allProducts, allShops] = await Promise.all([
    shopFilter
      ? db.product.findMany({ where: { shopId: shopFilter } })
      : db.product.findMany(),
    db.shop.findMany(),
  ])
  const products = allProducts
  const shops = shopFilter ? allShops.filter((s) => s.id === shopFilter) : allShops

  // Confirmed revenue = sum of totals from orders with paymentStatus = 'received' (excluding cancelled)
  const confirmedRevenue = orders
    .filter((o) => o.paymentStatus === 'received' && o.status !== 'cancelled')
    .reduce((s, o) => s + o.total, 0)

  // Pending payments = orders placed but paymentStatus = 'unpaid' (excluding cancelled)
  const pendingPaymentsOrders = orders.filter(
    (o) => o.paymentStatus === 'unpaid' && o.status !== 'cancelled'
  )
  const pendingPayments = pendingPaymentsOrders.reduce((s, o) => s + o.total, 0)
  const pendingPaymentsCount = pendingPaymentsOrders.length

  const totalCustomers = new Set(orders.map((o) => o.customerEmail)).size

  // Revenue by shop — only counts CONFIRMED payments (paymentStatus = 'received')
  const shopRev = new Map<string, number>()
  for (const o of orders) {
    if (o.status === 'cancelled') continue
    if (o.paymentStatus !== 'received') continue
    try {
      const items = JSON.parse(o.itemsJson) as any[]
      for (const it of items) {
        if (shopFilter && it.shopId !== shopFilter) continue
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

  // Orders by payment status
  const paymentCounts = new Map<string, number>()
  for (const o of orders) {
    paymentCounts.set(o.paymentStatus, (paymentCounts.get(o.paymentStatus) || 0) + 1)
  }
  const ordersByPaymentStatus = ['unpaid', 'received', 'refunded'].map((paymentStatus) => ({
    paymentStatus,
    count: paymentCounts.get(paymentStatus) || 0,
  }))

  // Revenue trend — last 7 days, only CONFIRMED payments
  const days: { date: string; revenue: number }[] = []
  const now = new Date()
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(now.getDate() - i)
    d.setHours(0, 0, 0, 0)
    const next = new Date(d)
    next.setDate(d.getDate() + 1)
    const rev = orders
      .filter(
        (o) =>
          o.paymentStatus === 'received' &&
          o.status !== 'cancelled' &&
          new Date(o.createdAt) >= d &&
          new Date(o.createdAt) < next
      )
      .reduce((s, o) => s + o.total, 0)
    days.push({ date: d.toISOString().slice(0, 10), revenue: Math.round(rev) })
  }

  // Top products by units sold — only the seller's products for shop_admin
  const productCount = new Map<string, { name: string; count: number; image: string }>()
  for (const o of orders) {
    if (o.status === 'cancelled') continue
    try {
      const items = JSON.parse(o.itemsJson) as any[]
      for (const it of items) {
        if (shopFilter && it.shopId !== shopFilter) continue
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
    .map((o) => ({
      ...o,
      createdAt: o.createdAt.toISOString(),
      paymentConfirmedAt: o.paymentConfirmedAt ? o.paymentConfirmedAt.toISOString() : null,
    }))

  return NextResponse.json({
    totalRevenue: Math.round(confirmedRevenue), // confirmed only
    pendingPayments: Math.round(pendingPayments),
    pendingPaymentsCount,
    totalOrders: orders.length,
    totalProducts: products.length,
    totalShops: shops.length,
    totalCustomers,
    revenueByShop,
    ordersByStatus,
    ordersByPaymentStatus,
    revenueTrend: days,
    topProducts,
    recentOrders,
  })
}
