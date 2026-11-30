import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

function normalize(g: any) {
  let credentials: Record<string, string> = {}
  try {
    credentials = JSON.parse(g.credentials || '{}')
  } catch {
    credentials = {}
  }
  return {
    ...g,
    credentials,
    createdAt: g.createdAt instanceof Date ? g.createdAt.toISOString() : String(g.createdAt),
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const { id } = await params
  const body = await req.json()
  const existing = await db.paymentGateway.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Gateway not found' }, { status: 404 })

  const data: any = {}
  for (const k of ['displayName', 'description', 'instructions', 'icon', 'isActive', 'isTestMode', 'sortOrder']) {
    if (k in body) data[k] = body[k]
  }
  if (typeof data.sortOrder === 'number') data.sortOrder = Number(data.sortOrder)
  if (body.credentials !== undefined) data.credentials = JSON.stringify(body.credentials || {})

  const updated = await db.paymentGateway.update({ where: { id }, data })
  return NextResponse.json(normalize(updated))
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const { id } = await params
  await db.paymentGateway.delete({ where: { id } }).catch(() => {})
  return NextResponse.json({ ok: true })
}
