import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

/** Mask credentials — show field names but hide actual secret values. */
function privateGateway(g: any) {
  let credentials: Record<string, string> = {}
  try { credentials = JSON.parse(g.credentials || '{}') } catch { credentials = {} }
  const maskedCredentials: Record<string, string> = {}
  for (const [k, v] of Object.entries(credentials)) {
    maskedCredentials[k] = v ? '••••' + String(v).slice(-2) : ''
  }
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
    credentials: maskedCredentials,
    hasCredentials: Object.keys(credentials).length > 0,
    createdAt: g.createdAt instanceof Date ? g.createdAt.toISOString() : String(g.createdAt),
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireSuperAdmin()
    const { id } = await params
    const body = await req.json()
    const existing = await db.paymentGateway.findUnique({ where: { id } })
    if (!existing) return NextResponse.json({ error: 'Gateway not found' }, { status: 404 })

    const data: any = {}
    for (const k of ['displayName', 'description', 'instructions', 'icon', 'isActive', 'isTestMode', 'sortOrder']) {
      if (k in body) data[k] = body[k]
    }
    if (typeof data.sortOrder === 'number') data.sortOrder = Number(data.sortOrder)
    // Only update credentials if the admin sent new (non-masked) values.
    // If the value looks like "••••xx" (masked), keep the existing credentials.
    if (body.credentials !== undefined) {
      const newCreds = body.credentials || {}
      let existingCreds: Record<string, string> = {}
      try { existingCreds = JSON.parse(existing.credentials || '{}') } catch {}
      const mergedCreds: Record<string, string> = { ...existingCreds }
      for (const [k, v] of Object.entries(newCreds)) {
        // If the value starts with "••••", it's the masked version — keep existing.
        if (typeof v === 'string' && v.startsWith('••••')) {
          // keep existing value
        } else {
          mergedCreds[k] = String(v)
        }
      }
      data.credentials = JSON.stringify(mergedCreds)
    }

    const updated = await db.paymentGateway.update({ where: { id }, data })
    return NextResponse.json(privateGateway(updated))
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireSuperAdmin()
    const { id } = await params
    await db.paymentGateway.delete({ where: { id } }).catch(() => {})
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}
