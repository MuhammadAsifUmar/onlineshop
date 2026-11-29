import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'
import { writeAudit } from '@/lib/auth/server-permissions'

/**
 * PUT /api/admin/shop-commission?shopId=...
 * Super admin sets the marketplace commission % for a shop, and can suspend/
 * reactivate a shop (suspended = pulled offline from the storefront, owner
 * locked out of /admin).
 *   Body: { commissionPercent?, status? }
 *   status: 'approved' (reactivate) | 'suspended'
 */
export async function PUT(req: NextRequest) {
  try {
    const admin = await requireSuperAdmin()
    const { searchParams } = new URL(req.url)
    const shopId = searchParams.get('shopId') || ''
    if (!shopId) return NextResponse.json({ error: 'shopId is required' }, { status: 400 })

    const shop = await db.shop.findUnique({ where: { id: shopId } })
    if (!shop) return NextResponse.json({ error: 'Shop not found' }, { status: 404 })

    const body = await req.json()
    const data: any = {}
    if (body.commissionPercent !== undefined) {
      const pct = Math.max(0, Math.min(100, Number(body.commissionPercent) || 0))
      data.commissionPercent = pct
    }
    if (body.status === 'suspended') {
      data.status = 'suspended'
      data.isActive = false
      // Also suspend the owner account so they can't log in.
      if (shop.ownerId) {
        await db.user.update({ where: { id: shop.ownerId }, data: { status: 'suspended' } })
      }
    } else if (body.status === 'approved') {
      data.status = 'approved'
      data.isActive = true
      if (shop.ownerId) {
        await db.user.update({ where: { id: shop.ownerId }, data: { status: 'approved' } })
      }
    }

    await db.shop.update({ where: { id: shopId }, data })

    await writeAudit({
      actorId: admin.id, actorEmail: admin.email, actorRole: admin.role,
      action: body.status === 'suspended' ? 'shop.suspend' : 'shop.commission.update',
      targetType: 'shop', target: shopId,
      summary: body.status === 'suspended'
        ? `Suspended shop "${shop.name}"`
        : `Updated commission for "${shop.name}" to ${data.commissionPercent ?? shop.commissionPercent}%`,
      metadata: data,
      req,
    })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}
