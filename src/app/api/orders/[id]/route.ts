import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser, getCurrentShop, AuthError } from '@/lib/auth/session'
import { validate, orderUpdateSchema } from '@/lib/validation/schemas'
import { apiErrorGuard } from '@/lib/api-error'

/**
 * PUT /api/orders/[id] — update an order.
 *
 * AUTHORIZATION:
 *   - Anonymous → 401
 *   - Customer → 403
 *   - Seller (shop_admin) → can only update orders touching their shop, and
 *     ONLY fulfillment fields (status, tracking, courier, customer info).
 *     Payment fields (paymentStatus, paymentMethod, paymentNotes) → 403.
 *   - Super admin → can update everything.
 *
 * STATE MACHINE:
 *   Enforces legal order + payment transitions (see LEGAL_*_TRANSITIONS).
 *
 * STOCK RESTORATION:
 *   When status transitions to 'cancelled', inventory is restored atomically.
 */
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return apiErrorGuard(async () => {
    // ── AUTH: require authentication ──
    const me = await getCurrentUser()
    if (!me) throw new AuthError('Authentication required', 401)
    if (me.role !== 'super_admin' && me.role !== 'shop_admin') {
      throw new AuthError('Only admins and sellers can modify orders', 403)
    }

    const { id } = await params

    // ── Zod validation ──
    const body = validate(orderUpdateSchema, await req.json())

    const existing = await db.order.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Order not found' }, { status: 404 })

    // ── SELLER SCOPING: verify the order touches their shop ──
    if (me.role === 'shop_admin') {
      const shop = await getCurrentShop(me)
      if (!shop) throw new AuthError('No shop found for your account', 403)
      const touchesMine =
        existing.shopId === shop.id ||
        (() => {
          try {
            const items = JSON.parse(existing.itemsJson || '[]')
            return Array.isArray(items) && items.some((i: any) => i.shopId === shop.id)
          } catch {
            return false
          }
        })()
      if (!touchesMine)
        throw new AuthError('This order does not belong to your shop', 403)

      // ── SELLERS CANNOT CHANGE PAYMENT FIELDS ──
      if (body.paymentStatus !== undefined && body.paymentStatus !== existing.paymentStatus) {
        throw new AuthError('Only the platform owner can confirm payments', 403)
      }
      if (body.paymentMethod !== undefined || body.paymentNotes !== undefined) {
        throw new AuthError('Only the platform owner can modify payment details', 403)
      }
    }

    // ── ORDER STATE MACHINE ──
    const LEGAL_STATUS_TRANSITIONS: Record<string, string[]> = {
      pending: ['processing', 'shipped', 'cancelled'],
      processing: ['shipped', 'cancelled'],
      shipped: ['delivered', 'cancelled'],
      delivered: [],
      cancelled: [],
    }
    const LEGAL_PAYMENT_TRANSITIONS: Record<string, string[]> = {
      unpaid: ['received', 'refunded'],
      received: ['refunded'],
      refunded: [],
    }

    const data: any = {}

    // ── Status transition + delivery timestamps ──
    if (body.status) {
      const allowed = LEGAL_STATUS_TRANSITIONS[existing.status] || []
      if (!allowed.includes(body.status)) {
        return NextResponse.json({
          error: `Cannot transition order from "${existing.status}" to "${body.status}". Allowed: ${allowed.length ? allowed.join(', ') : 'none (terminal state)'}`,
        }, { status: 400 })
      }
      data.status = body.status
      if (body.status === 'shipped' && !existing.shippedAt) {
        data.shippedAt = new Date()
        data.deliveredAt = null
        data.deliveryDays = null
      } else if (body.status === 'delivered') {
        data.deliveredAt = new Date()
        const from = existing.shippedAt || existing.createdAt
        data.deliveryDays = Math.round(((data.deliveredAt.getTime() - from.getTime()) / 86400000) * 10) / 10
      } else if (body.status === 'cancelled') {
        data.shippedAt = null
        data.deliveredAt = null
        data.deliveryDays = null
      }
    }

    // ── Fulfillment fields (sellers + admin) ──
    if (body.courierSlug !== undefined) data.courierSlug = body.courierSlug || null
    if (body.trackingNumber !== undefined) data.trackingNumber = body.trackingNumber || null
    if (body.customerName) data.customerName = body.customerName
    if (body.customerEmail) data.customerEmail = body.customerEmail
    if (body.customerPhone !== undefined) data.customerPhone = body.customerPhone
    if (body.address) data.address = body.address
    if (body.city) data.city = body.city
    if (body.zip) data.zip = body.zip
    if (body.notes !== undefined) data.notes = body.notes

    // ── Payment fields (super admin ONLY — verified above) ──
    if (body.paymentMethod !== undefined) data.paymentMethod = body.paymentMethod || null
    if (body.paymentNotes !== undefined) data.paymentNotes = body.paymentNotes || null
    if (body.paymentStatus !== undefined) {
      const allowedPayment = LEGAL_PAYMENT_TRANSITIONS[existing.paymentStatus] || []
      if (!allowedPayment.includes(body.paymentStatus)) {
        return NextResponse.json({
          error: `Cannot transition payment from "${existing.paymentStatus}" to "${body.paymentStatus}". Allowed: ${allowedPayment.length ? allowedPayment.join(', ') : 'none (terminal)'}`,
        }, { status: 400 })
      }
      data.paymentStatus = body.paymentStatus
      if (body.paymentStatus === 'received' && !existing.paymentConfirmedAt) {
        data.paymentConfirmedAt = new Date()
        data.paymentConfirmedBy = me.email
      } else if (body.paymentStatus === 'refunded') {
        data.paymentStatus = 'refunded'
      }
    }

    // ── ATOMIC order update + inventory restoration + audit history ──
    // The conditional order update makes cancellation idempotent under
    // concurrent requests: only the request that wins the status transition
    // restores inventory.
    const updated = await db.$transaction(async (tx) => {
      const changed = await tx.order.updateMany({
        where: { id, status: existing.status },
        data,
      })
      if (changed.count !== 1) {
        throw new AuthError('Order was changed by another request. Please refresh and retry.', 409)
      }

      if (body.status === 'cancelled' && existing.status !== 'cancelled') {
        let items: any[] = []
        try { items = JSON.parse(existing.itemsJson || '[]') } catch { items = [] }
        for (const item of items) {
          if (!item?.productId || !Number.isFinite(Number(item.qty)) || Number(item.qty) <= 0) continue
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: Math.round(Number(item.qty)) } },
          })
        }
      }

      if (body.status && body.status !== existing.status) {
        await tx.orderStatusHistory.create({
          data: {
            orderId: id,
            actorId: me.id,
            actorEmail: me.email,
            field: 'status',
            oldValue: existing.status,
            newValue: body.status,
          },
        })
      }
      if (body.paymentStatus && body.paymentStatus !== existing.paymentStatus) {
        await tx.orderStatusHistory.create({
          data: {
            orderId: id,
            actorId: me.id,
            actorEmail: me.email,
            field: 'paymentStatus',
            oldValue: existing.paymentStatus,
            newValue: body.paymentStatus,
          },
        })
      }

      return tx.order.findUniqueOrThrow({ where: { id } })
    })

    return NextResponse.json({
      ...updated,
      createdAt: updated.createdAt.toISOString(),
      paymentConfirmedAt: updated.paymentConfirmedAt ? updated.paymentConfirmedAt.toISOString() : null,
    })
  })
}

/**
 * DELETE /api/orders/[id] — delete an order.
 *   Super admin ONLY. Anonymous + sellers + customers → 401/403.
 */
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return apiErrorGuard(async () => {
    // ── AUTH: require super admin ──
    const me = await getCurrentUser()
    if (!me) throw new AuthError('Authentication required', 401)
    if (me.role !== 'super_admin') throw new AuthError('Only the platform owner can delete orders', 403)

    const { id } = await params

    await db.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({ where: { id } })
      if (!existing) throw new AuthError('Order not found', 404)
      if (existing.status !== 'cancelled' && existing.status !== 'delivered') {
        let items: any[] = []
        try { items = JSON.parse(existing.itemsJson || '[]') } catch { items = [] }
        for (const item of items) {
          if (!item?.productId || !Number.isFinite(Number(item.qty)) || Number(item.qty) <= 0) continue
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: Math.round(Number(item.qty)) } },
          })
        }
      }
      await tx.order.delete({ where: { id } })
    })
    return NextResponse.json({ ok: true })
  })
}
