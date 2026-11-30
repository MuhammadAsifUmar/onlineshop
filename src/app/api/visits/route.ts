import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getClientIp, classifyDevice, classifySource, lookupGeo } from '@/lib/geo'
import { cached, invalidateCache } from '@/lib/cache'

/**
 * Visitor analytics — anonymous page-view tracking + stats.
 *
 * POST /api/visits  { sessionId, path, referrer?, shopSlug? }
 *   Records a page view with server-side geolocation (city/country from IP),
 *   device classification (mobile/desktop/tablet/bot), browser/OS, and traffic
 *   source (direct/search/social/referral). De-duplicated per session+path for
 *   30 minutes. Returns current aggregate stats so the storefront counter
 *   updates instantly for the visitor who just landed.
 *
 * GET /api/visits
 *   Public stats: total visitors, total views, today's visitors, live now
 *   (active in the last 5 minutes), plus a last-7-days trend. No personal data
 *   is ever exposed — only aggregate numbers.
 */

const DEDUPE_WINDOW_MIN = 30
const LIVE_WINDOW_MIN = 5

async function computeStats() {
  const now = new Date()
  const liveCutoff = new Date(now.getTime() - LIVE_WINDOW_MIN * 60 * 1000)
  const todayStart = new Date(now)
  todayStart.setHours(0, 0, 0, 0)
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

  const [allTime, totalViews] = await Promise.all([
    db.visit.groupBy({ by: ['sessionId'] }),
    db.visit.count(),
  ])
  const totalVisitors = allTime.length

  const recent = await db.visit.findMany({
    where: { createdAt: { gte: weekAgo } },
    select: { sessionId: true, createdAt: true },
  })

  const liveSessions = new Set(
    recent.filter((r) => r.createdAt >= liveCutoff).map((r) => r.sessionId)
  )
  const todaySessions = new Set(
    recent.filter((r) => r.createdAt >= todayStart).map((r) => r.sessionId)
  )

  const days: { date: string; visitors: number; views: number }[] = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date(todayStart)
    d.setDate(todayStart.getDate() - i)
    const next = new Date(d)
    next.setDate(d.getDate() + 1)
    const dayRows = recent.filter((r) => r.createdAt >= d && r.createdAt < next)
    days.push({
      date: d.toISOString().slice(0, 10),
      visitors: new Set(dayRows.map((r) => r.sessionId)).size,
      views: dayRows.length,
    })
  }

  return {
    totalVisitors,
    totalViews,
    todayVisitors: todaySessions.size,
    liveNow: liveSessions.size,
    last7Days: days,
  }
}

export async function POST(req: NextRequest) {
  let body: { sessionId?: string; path?: string; referrer?: string; shopSlug?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const sessionId = String(body.sessionId ?? '').trim().slice(0, 64)
  if (!sessionId) {
    return NextResponse.json({ error: 'sessionId is required' }, { status: 400 })
  }
  const path = String(body.path ?? '/').slice(0, 200) || '/'
  const referrer = body.referrer ? String(body.referrer).slice(0, 300) : null
  const shopSlug = body.shopSlug ? String(body.shopSlug).slice(0, 120) : null

  // De-dupe: same visitor on the same path within the window = same visit
  const cutoff = new Date(Date.now() - DEDUPE_WINDOW_MIN * 60 * 1000)
  const dup = await db.visit.findFirst({
    where: { sessionId, path, createdAt: { gte: cutoff } },
    select: { id: true },
  })

  if (!dup) {
    // Gather geolocation + device + source (best-effort; never blocks the visit).
    const ua = req.headers.get('user-agent')
    const ip = getClientIp(req)
    const host = req.headers.get('host')
    const geo: any = ip ? await lookupGeo(ip).catch(() => ({})) : {}
    const device: any = classifyDevice(ua)
    const source = classifySource(referrer, host)

    await db.visit.create({
      data: {
        sessionId,
        path,
        referrer,
        shopSlug,
        ip: geo.ip || null,
        city: geo.city || null,
        region: geo.region || null,
        country: geo.country || null,
        countryCode: geo.countryCode || null,
        device: device.device || null,
        browser: device.browser || null,
        os: device.os || null,
        source,
      },
    })
  }

  const stats = await computeStats()
  invalidateCache('visit-stats')
  return NextResponse.json({ recorded: !dup, ...stats })
}

export async function GET() {
  // Cache the stats for 30s — the "live now" counter doesn't need sub-second freshness.
  const stats = await cached('visit-stats', 30_000, computeStats)
  return NextResponse.json(stats)
}
