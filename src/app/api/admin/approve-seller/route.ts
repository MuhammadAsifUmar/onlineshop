import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'
import { writeAudit } from '@/lib/auth/server-permissions'
import { notify } from '@/lib/notify'

/**
 * POST /api/admin/approve-seller
 * Super admin approves or rejects a pending seller.
 *   Body: { userId, action: 'approve' | 'reject', reason? }
 * On approve:
 *   - user.status = approved, user.approvedAt = now, user.approvedBy = admin.id
 *   - shop.status = approved, shop.isActive = true (goes live on storefront)
 *   - audit log entry
 * On reject:
 *   - user.status = rejected, user.rejectionReason = reason
 *   - shop.status = rejected (stays inactive)
 */
export async function POST(req: NextRequest) {
  try {
    const admin = await requireSuperAdmin()
    const body = await req.json()
    const userId = String(body.userId || '')
    const action = String(body.action || '')
    const reason = String(body.reason || '').trim() || null

    if (!userId || !['approve', 'reject'].includes(action)) {
      return NextResponse.json({ error: 'userId and action (approve|reject) are required' }, { status: 400 })
    }

    const user = await db.user.findUnique({ where: { id: userId } })
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })
    if (user.role !== 'shop_admin') return NextResponse.json({ error: 'Only sellers can be approved' }, { status: 400 })

    if (action === 'approve') {
      await db.user.update({
        where: { id: userId },
        data: { status: 'approved', approvedAt: new Date(), approvedBy: admin.id, rejectionReason: null },
      })
      // Approve the user's shop too (go live on the storefront).
      const shop = await db.shop.findFirst({ where: { ownerId: userId } })
      if (shop) {
        await db.shop.update({
          where: { id: shop.id },
          data: { status: 'approved', isActive: true, approvedAt: new Date(), approvedBy: admin.id, rejectionReason: null },
        })
      }
      await writeAudit({
        actorId: admin.id, actorEmail: admin.email, actorRole: admin.role,
        action: 'seller.approve',
        targetType: 'user', target: userId,
        summary: `Approved seller ${user.email}`,
        metadata: { shopId: shop?.id, shopName: shop?.name },
        req,
      })
      await notify({
        userId,
        role: 'shop_admin',
        type: 'seller.approved',
        title: 'Your shop has been approved!',
        message: 'Your seller account is now active. You can start listing products.',
        link: '/admin',
      })
      return NextResponse.json({ ok: true, status: 'approved' })
    } else {
      await db.user.update({
        where: { id: userId },
        data: { status: 'rejected', rejectionReason: reason },
      })
      const shop = await db.shop.findFirst({ where: { ownerId: userId } })
      if (shop) {
        await db.shop.update({
          where: { id: shop.id },
          data: { status: 'rejected', isActive: false, rejectionReason: reason },
        })
      }
      await writeAudit({
        actorId: admin.id, actorEmail: admin.email, actorRole: admin.role,
        action: 'seller.reject',
        targetType: 'user', target: userId,
        summary: `Rejected seller ${user.email}`,
        metadata: { reason },
        req,
      })
      return NextResponse.json({ ok: true, status: 'rejected' })
    }
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}
