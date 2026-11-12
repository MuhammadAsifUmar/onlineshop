import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const existing = await db.order.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Order not found' }, { status: 404 })
  const data: any = {}
  if (body.status) data.status = body.status
  if (body.customerName) data.customerName = body.customerName
  if (body.customerEmail) data.customerEmail = body.customerEmail
  if (body.customerPhone !== undefined) data.customerPhone = body.customerPhone
  if (body.address) data.address = body.address
  if (body.city) data.city = body.city
  if (body.zip) data.zip = body.zip
  if (body.notes !== undefined) data.notes = body.notes

  // Payment confirmation workflow
  if (body.paymentMethod !== undefined) data.paymentMethod = body.paymentMethod || null
  if (body.paymentNotes !== undefined) data.paymentNotes = body.paymentNotes || null
  if (body.paymentStatus !== undefined) {
    const newStatus = body.paymentStatus
    data.paymentStatus = newStatus
    if (newStatus === 'received' && !existing.paymentConfirmedAt) {
      // First time confirming receipt — stamp it + who confirmed
      data.paymentConfirmedAt = new Date()
      data.paymentConfirmedBy = body.paymentConfirmedBy || 'admin'
    } else if (newStatus === 'unpaid' && existing.paymentStatus === 'received') {
      // Reverting a confirmed payment (e.g. chargeback) — clear confirmation
      data.paymentConfirmedAt = null
      data.paymentConfirmedBy = null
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
  await db.order.delete({ where: { id } }).catch(() => {})
  return NextResponse.json({ ok: true })
}
