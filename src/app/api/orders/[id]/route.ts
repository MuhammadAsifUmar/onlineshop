import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser, getCurrentShop } from '@/lib/auth/session'

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const existing = await db.order.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Order not found' }, { status: 404 })

  // Shop-admin scoping: a seller may only update orders that include their shop.
  const me = await getCurrentUser()
  if (me?.role === 'shop_admin') {
    const shop = await getCurrentShop(me)
    if (!shop) return NextResponse.json({ error: 'No shop found for your account' }, { status: 403 })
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
      return NextResponse.json({ error: 'This order does not belong to your shop' }, { status: 403 })
    // Sellers may change fulfillment status + tracking, but NOT payment status
    // (only the platform owner confirms money received).
    if (body.paymentStatus !== undefined && body.paymentStatus !== existing.paymentStatus) {
      return NextResponse.json({ error: 'Only the platform owner can confirm payments' }, { status: 403 })
    }
  }

  const data: any = {}
  // ── ORDER STATE MACHINE ──
  // Legal transitions:
  //   pending    → processing, shipped, cancelled
  //   processing → shipped, cancelled
  //   shipped    → delivered, cancelled
  //   delivered  → (terminal — no further transitions)
  //   cancelled  → (terminal — no further transitions)
  // Payment status transitions:
  //   unpaid     → received, refunded
  //   received   → refunded
  //   refunded   → (terminal)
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

  // Delivery-time tracking: stamp timestamps when status transitions.
  if (body.status) {
    // Validate the transition is legal.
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
  if (body.courierSlug !== undefined) data.courierSlug = body.courierSlug || null
  if (body.trackingNumber !== undefined) data.trackingNumber = body.trackingNumber || null
  if (body.customerName) data.customerName = body.customerName
  if (body.customerEmail) data.customerEmail = body.customerEmail
  if (body.customerPhone !== undefined) data.customerPhone = body.customerPhone
  if (body.address) data.address = body.address
  if (body.city) data.city = body.city
  if (body.zip) data.zip = body.zip
  if (body.notes !== undefined) data.notes = body.notes

  // Payment confirmation workflow (platform owner only)
  if (body.paymentMethod !== undefined) data.paymentMethod = body.paymentMethod || null
  if (body.paymentNotes !== undefined) data.paymentNotes = body.paymentNotes || null
  if (body.paymentStatus !== undefined) {
    // Validate the payment transition is legal.
    const allowedPayment = LEGAL_PAYMENT_TRANSITIONS[existing.paymentStatus] || []
    if (!allowedPayment.includes(body.paymentStatus)) {
      return NextResponse.json({
        error: `Cannot transition payment from "${existing.paymentStatus}" to "${body.paymentStatus}". Allowed: ${allowedPayment.length ? allowedPayment.join(', ') : 'none (terminal)'}`,
      }, { status: 400 })
    }
    data.paymentStatus = body.paymentStatus
    if (body.paymentStatus === 'received' && !existing.paymentConfirmedAt) {
      data.paymentConfirmedAt = new Date()
      data.paymentConfirmedBy = body.paymentConfirmedBy || 'admin'
    } else if (body.paymentStatus === 'refunded') {
      // Keep the original confirmation record but mark as refunded.
      data.paymentStatus = 'refunded'
    }
  }

  const updated = await db.order.update({ where: { id }, data })
  return NextResponse.json({
    ...updated,
    createdAt: updated.createdAt.toISOString(),
    paymentConfirmedAt: updated.paymentConfirmedAt ? updated.paymentConfirmedAt.toISOString() : null,
  })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  // Sellers may not delete orders — only the platform owner.
  const me = await getCurrentUser()
  if (me && me.role === 'shop_admin')
    return NextResponse.json({ error: 'Only the platform owner can delete orders' }, { status: 403 })
  await db.order.delete({ where: { id } }).catch(() => {})
  return NextResponse.json({ ok: true })
}
