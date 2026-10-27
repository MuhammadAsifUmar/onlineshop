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
  const updated = await db.order.update({ where: { id }, data })
  return NextResponse.json({ ...updated, createdAt: updated.createdAt.toISOString() })
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await db.order.delete({ where: { id } }).catch(() => {})
  return NextResponse.json({ ok: true })
}
