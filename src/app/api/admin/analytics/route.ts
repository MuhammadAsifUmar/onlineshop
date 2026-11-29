import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

/**
 * GET /api/admin/analytics
 * Super-admin analytics dashboard data:
 *   - visitorLocations: top cities/countries with visitor counts
 *   - trafficSources: breakdown by source (direct/search/social/referral/internal)
 *   - deviceBreakdown: mobile/desktop/tablet/bot counts
 *   - salesForecast: next-7-day revenue forecast from historical order trend
 *   - topProductsByRevenue: best-selling products
 *   - topShopsByRevenue: best-performing sellers
 *   - deliveryPerformance: avg delivery days per courier + overall
 *   - orderStatusTrend: orders per day last 30 days
 *   - recentVisitors: latest 30 visits with location + device + source
 *   - verifiedSellers: count of verified shops
 */
export async function GET(req: NextRequest) {
  try {
    await requireSuperAdmin()
    const { searchParams } = new URL(req.url)
    const days = Number(searchParams.get('days') || '30')

    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
    const visits = await db.visit.findMany({
      where: { createdAt: { gte: since } },
      select: { city: true, country: true, countryCode: true, source: true, device: true, browser: true, os: true, path: true, shopSlug: true, createdAt: true, sessionId: true },
      take: 5000,
    })

    // Top cities (by distinct visitors)
    const cityMap = new Map<string, number>()
    const countryMap = new Map<string, number>()
    const sourceMap = new Map<string, number>()
    const deviceMap = new Map<string, number>()
    const browserMap = new Map<string, number>()
    const osMap = new Map<string, number>()
    const sessionCities = new Map<string, string>() // dedupe visitors by city

    for (const v of visits) {
      const cityKey = v.city && v.country ? `${v.city}, ${v.country}` : 'Unknown'
      if (!sessionCities.has(v.sessionId)) {
        sessionCities.set(v.sessionId, cityKey)
        cityMap.set(cityKey, (cityMap.get(cityKey) || 0) + 1)
        const cKey = v.country || 'Unknown'
        countryMap.set(cKey, (countryMap.get(cKey) || 0) + 1)
      }
      if (v.source) sourceMap.set(v.source, (sourceMap.get(v.source) || 0) + 1)
      if (v.device) deviceMap.set(v.device, (deviceMap.get(v.device) || 0) + 1)
      if (v.browser) browserMap.set(v.browser, (browserMap.get(v.browser) || 0) + 1)
      if (v.os) osMap.set(v.os, (osMap.get(v.os) || 0) + 1)
    }

    const top = (m: Map<string, number>, n = 10) =>
      [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([key, count]) => ({ key, count }))

    // Orders + revenue trend for forecasting
    const orders = await db.order.findMany({
      where: { createdAt: { gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) } },
      select: { total: true, status: true, createdAt: true, shopId: true, courierSlug: true, deliveredAt: true, shippedAt: true, deliveryDays: true, paymentStatus: true, itemsJson: true },
      take: 5000,
    })

    // Daily revenue (last 90 days) for forecasting
    const dailyRev = new Map<string, number>()
    for (const o of orders) {
      if (o.paymentStatus === 'received' || o.status === 'delivered') {
        const d = o.createdAt.toISOString().slice(0, 10)
        dailyRev.set(d, (dailyRev.get(d) || 0) + o.total)
      }
    }
    const dailyRevSeries = [...dailyRev.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([date, rev]) => ({ date, revenue: rev }))

    // Simple forecast: 7-day moving average of last 14 days, projected forward 7 days
    const recentRev = dailyRevSeries.slice(-14).map((d) => d.revenue)
    const avgRevenue = recentRev.length ? recentRev.reduce((a, b) => a + b, 0) / recentRev.length : 0
    const forecast7d = Array.from({ length: 7 }, (_, i) => ({
      date: new Date(Date.now() + (i + 1) * 86400000).toISOString().slice(0, 10),
      predicted: Math.round(avgRevenue),
    }))

    // Top products by revenue (from itemsJson)
    const productRevMap = new Map<string, { name: string; image: string; shopName: string; revenue: number; count: number }>()
    for (const o of orders) {
      try {
        const items = JSON.parse(o.itemsJson || '[]')
        for (const item of items) {
          const key = item.productId
          const existing = productRevMap.get(key) || { name: item.name, image: item.image, shopName: item.shopName, revenue: 0, count: 0 }
          existing.revenue += item.price * item.qty
          existing.count += item.qty
          productRevMap.set(key, existing)
        }
      } catch {}
    }
    const topProducts = [...productRevMap.entries()].sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 8).map(([id, v]) => ({ id, ...v }))

    // Top shops by revenue
    const shopRevMap = new Map<string, number>()
    const shops = await db.shop.findMany({ select: { id: true, name: true, color: true, verificationLevel: true, trustScore: true } })
    const shopById = new Map(shops.map((s) => [s.id, s]))
    for (const o of orders) {
      if (o.shopId) {
        try {
          const items = JSON.parse(o.itemsJson || '[]')
          for (const item of items) {
            // attribute revenue to the shop the item belongs to
            const shop = shopById.get(item.shopId)
            if (shop) shopRevMap.set(item.shopId, (shopRevMap.get(item.shopId) || 0) + item.price * item.qty)
          }
        } catch {}
      }
    }
    const topShops = [...shopRevMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([id, rev]) => ({
      id, name: shopById.get(id)?.name || '—', color: shopById.get(id)?.color || '#999', verificationLevel: shopById.get(id)?.verificationLevel || 'none', trustScore: shopById.get(id)?.trustScore || 0, revenue: rev,
    }))

    // Delivery performance
    const delivered = orders.filter((o) => o.deliveryDays != null)
    const courierPerfMap = new Map<string, { count: number; totalDays: number }>()
    for (const o of delivered) {
      const k = o.courierSlug || 'unknown'
      const ex = courierPerfMap.get(k) || { count: 0, totalDays: 0 }
      ex.count++
      ex.totalDays += o.deliveryDays || 0
      courierPerfMap.set(k, ex)
    }
    const courierPerformance = [...courierPerfMap.entries()].map(([slug, v]) => ({ slug, avgDays: v.count ? v.totalDays / v.count : 0, count: v.count }))
    const avgDeliveryDays = delivered.length ? delivered.reduce((s, o) => s + (o.deliveryDays || 0), 0) / delivered.length : 0

    // Order status trend (last 30 days)
    const orderTrend: { date: string; orders: number; revenue: number }[] = []
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date()
      d.setHours(0, 0, 0, 0)
      d.setDate(d.getDate() - i)
      const next = new Date(d)
      next.setDate(d.getDate() + 1)
      const dayOrders = orders.filter((o) => o.createdAt >= d && o.createdAt < next)
      orderTrend.push({
        date: d.toISOString().slice(0, 10),
        orders: dayOrders.length,
        revenue: dayOrders.filter((o) => o.paymentStatus === 'received' || o.status === 'delivered').reduce((s, o) => s + o.total, 0),
      })
    }

    // Recent visitors (last 30, with location)
    const recentVisits = (await db.visit.findMany({
      orderBy: { createdAt: 'desc' },
      take: 30,
      select: { city: true, region: true, country: true, countryCode: true, device: true, browser: true, source: true, path: true, createdAt: true, sessionId: true },
    })).map((v) => ({
      ...v,
      location: v.city ? `${v.city}${v.country ? ', ' + v.country : ''}` : 'Unknown',
      createdAt: v.createdAt.toISOString(),
    }))

    const verifiedSellers = shops.filter((s) => s.verificationLevel !== 'none').length
    const totalRevenue = orders.filter((o) => o.paymentStatus === 'received' || o.status === 'delivered').reduce((s, o) => s + o.total, 0)

    return NextResponse.json({
      range: { days, since: since.toISOString() },
      visitorLocations: { cities: top(cityMap, 15), countries: top(countryMap, 15) },
      trafficSources: top(sourceMap, 10),
      deviceBreakdown: { devices: top(deviceMap), browsers: top(browserMap), oss: top(osMap) },
      salesForecast: { historical: dailyRevSeries.slice(-30), forecast: forecast7d, avgDailyRevenue: Math.round(avgRevenue), totalRevenue },
      topProductsByRevenue: topProducts,
      topShopsByRevenue: topShops,
      deliveryPerformance: { avgDeliveryDays, couriers: courierPerformance, deliveredCount: delivered.length },
      orderStatusTrend: orderTrend,
      recentVisitors: recentVisits,
      verifiedSellers,
      totalShops: shops.length,
    })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}
