import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'
import { getCurrentUser } from '@/lib/auth/session'

/**
 * Payment gateway serializers.
 *
 * PUBLIC (for checkout): excludes credentials, salts, secrets — returns only
 *   key, displayName, description, instructions, icon, isActive, isTestMode, sortOrder.
 *
 * PRIVATE (admin only): includes credentials JSON (for editing), but the
 *   credentials field is masked when sent to the admin (keys shown, values
 *   replaced with "••••") so the admin can see WHAT's configured without
 *   seeing the actual secret values in the browser.
 */

function publicGateway(g: any) {
  return {
    id: g.id,
    key: g.key,
    displayName: g.displayName,
    description: g.description,
    instructions: g.instructions,
    icon: g.icon,
    isActive: g.isActive,
    isTestMode: g.isTestMode,
    sortOrder: g.sortOrder,
    createdAt: g.createdAt instanceof Date ? g.createdAt.toISOString() : String(g.createdAt),
  }
}

function privateGateway(g: any) {
  let credentials: Record<string, string> = {}
  try { credentials = JSON.parse(g.credentials || '{}') } catch { credentials = {} }
  // Mask credential values — show the key names but replace values with dots
  // so the admin can see what fields exist without seeing the actual secrets.
  const maskedCredentials: Record<string, string> = {}
  for (const [k, v] of Object.entries(credentials)) {
    maskedCredentials[k] = v ? '••••' + String(v).slice(-2) : ''
  }
  return {
    ...publicGateway(g),
    credentials: maskedCredentials,
    hasCredentials: Object.keys(credentials).length > 0,
  }
}

// GET /api/payment-gateways — list gateways.
//   ?active=true → public (checkout) — no credentials, no secrets.
//   no param → admin only (requires auth) — masked credentials for editing.
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const onlyActive = searchParams.get('active') === 'true'

    // If requesting active-only (checkout), return the PUBLIC serializer — no auth needed.
    if (onlyActive) {
      const gateways = await db.paymentGateway.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
      })
      return NextResponse.json(gateways.map(publicGateway))
    }

    // Full list (admin) — require super admin + return masked credentials.
    await requireSuperAdmin()
    const gateways = await db.paymentGateway.findMany({ orderBy: { sortOrder: 'asc' } })
    return NextResponse.json(gateways.map(privateGateway))
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}

// POST /api/payment-gateways — create a new gateway (admin)
export async function POST(req: NextRequest) {
  try {
    await requireSuperAdmin()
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
    return NextResponse.json(privateGateway(gw), { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}
