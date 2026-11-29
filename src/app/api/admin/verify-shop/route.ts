import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'
import { writeAudit } from '@/lib/auth/server-permissions'

/**
 * PUT /api/admin/verify-shop?shopId=...
 * Super admin grants a verification level to a shop (basic/verified/premium/none).
 * Also recomputes the shop's trust score (0-100) from:
 *   - verificationLevel (none=0, basic=20, verified=40, premium=60)
 *   - approved reviews (up to +25)
 *   - order completion rate (up to +10)
 *   - fast delivery (under 3 days avg → up to +5)
 */
export async function PUT(req: NextRequest) {
  try {
    const admin = await requireSuperAdmin()
    const { searchParams } = new URL(req.url)
    const shopId = searchParams.get('shopId') || ''
    if (!shopId) return NextResponse.json({ error: 'shopId is required' }, { status: 400 })

    const body = await req.json()
    const level = String(body.level || 'none')
    if (!['none', 'basic', 'verified', 'premium'].includes(level)) {
      return NextResponse.json({ error: 'Invalid verification level' }, { status: 400 })
    }

    const shop = await db.shop.findUnique({ where: { id: shopId } })
    if (!shop) return NextResponse.json({ error: 'Shop not found' }, { status: 404 })

    // Recompute trust score
    const baseScore = level === 'premium' ? 60 : level === 'verified' ? 40 : level === 'basic' ? 20 : 0
    const reviews = await db.review.findMany({
      where: { productId: { in: (await db.product.findMany({ where: { shopId }, select: { id: true } })).map((p) => p.id) }, status: 'approved' },
      select: { rating: true },
    })
    const reviewScore = reviews.length ? Math.min(25, Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length / 5) * 25)) : 0
    const orders = await db.order.findMany({ where: { shopId }, select: { status: true, deliveryDays: true } })
    const completed = orders.filter((o) => o.status === 'delivered').length
    const completionRate = orders.length ? completed / orders.length : 0
    const completionScore = Math.round(completionRate * 10)
    const delivered = orders.filter((o) => o.deliveryDays != null)
    const avgDays = delivered.length ? delivered.reduce((s, o) => s + (o.deliveryDays || 0), 0) / delivered.length : 0
    const deliveryScore = avgDays > 0 && avgDays < 3 ? 5 : avgDays > 0 && avgDays < 5 ? 3 : 0
    const trustScore = Math.min(100, baseScore + reviewScore + completionScore + deliveryScore)

    await db.shop.update({
      where: { id: shopId },
      data: {
        verificationLevel: level,
        verifiedAt: level === 'none' ? null : new Date(),
        verifiedBy: level === 'none' ? null : admin.id,
        trustScore,
      },
    })

    await writeAudit({
      actorId: admin.id, actorEmail: admin.email, actorRole: admin.role,
      action: 'shop.verify',
      targetType: 'shop', target: shopId,
      summary: `Set "${shop.name}" verification level to ${level} (trust score: ${trustScore})`,
      metadata: { level, trustScore },
      req,
    })

    return NextResponse.json({ ok: true, verificationLevel: level, trustScore })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}
