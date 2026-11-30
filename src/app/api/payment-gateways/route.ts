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

// GET /api/payment-gateways — list gateways. ?active=true returns only active (for checkout).
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const onlyActive = searchParams.get('active') === 'true'
  const gateways = await db.paymentGateway.findMany({
    where: onlyActive ? { isActive: true } : {},
    orderBy: { sortOrder: 'asc' },
  })
  return NextResponse.json(gateways.map(normalize))
}

// POST /api/payment-gateways — create a new gateway (admin)
export async function POST(req: NextRequest) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const body = await req.json()
  const { key, displayName, description, instructions, icon, isActive, isTestMode, sortOrder, credentials } = body
  if (!key || !displayName) {
    return NextResponse.json({ error: 'key and displayName are required' }, { status: 400 })
  }
  const existing = await db.paymentGateway.findUnique({ where: { key } })
  if (existing) {
    return NextResponse.json({ error: 'A gateway with this key already exists' }, { status: 409 })
  }
  const gw = await db.paymentGateway.create({
    data: {
      key,
      displayName,
      description: description || '',
      instructions: instructions || '',
      icon: icon || null,
      isActive: !!isActive,
      isTestMode: !!isTestMode,
      sortOrder: Number(sortOrder || 0),
      credentials: JSON.stringify(credentials || {}),
    },
  })
  return NextResponse.json(normalize(gw), { status: 201 })
}
