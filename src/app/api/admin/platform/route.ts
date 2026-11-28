import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'
import { writeAudit } from '@/lib/auth/server-permissions'

/**
 * GET /api/admin/platform — current platform-control settings (super admin only).
 * Returns a key-value map of platform-level controls:
 *   maintenanceMode       'true' | 'false'      — storefront shows maintenance page
 *   registrationsEnabled  'true' | 'false'      — block new seller registrations
 *   announcementActive    'true' | 'false'      — show the announcement bar
 *   announcement          string                 — announcement bar text
 *   adminWhatsapp         string                 — super admin's WhatsApp number
 *   defaultCommissionPct  string (number)        — default commission % for new shops
 *   maxProductsPerShop    string (number)        — cap on products per shop
 *   requireOrderApproval  'true' | 'false'      — orders above threshold need approval
 *   orderApprovalThreshold string (number)       — Rs. amount above which approval needed
 */
export async function GET() {
  try {
    await requireSuperAdmin()
    const PLATFORM_KEYS = [
      'maintenanceMode', 'registrationsEnabled', 'announcementActive', 'announcement',
      'adminWhatsapp', 'defaultCommissionPct', 'maxProductsPerShop',
      'requireOrderApproval', 'orderApprovalThreshold',
    ]
    const rows = await db.setting.findMany({ where: { key: { in: PLATFORM_KEYS } } })
    const map: Record<string, string> = {}
    for (const r of rows) map[r.key] = r.value
    // sensible defaults
    const defaults: Record<string, string> = {
      maintenanceMode: 'false',
      registrationsEnabled: 'true',
      announcementActive: 'false',
      announcement: '',
      adminWhatsapp: '',
      defaultCommissionPct: '0',
      maxProductsPerShop: '500',
      requireOrderApproval: 'false',
      orderApprovalThreshold: '10000',
    }
    return NextResponse.json({ ...defaults, ...map })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}

/**
 * PUT /api/admin/platform — super admin updates platform-control settings.
 * Body: { ...settings }
 */
export async function PUT(req: NextRequest) {
  try {
    const admin = await requireSuperAdmin()
    const body = await req.json()
    const ALLOWED = [
      'maintenanceMode', 'registrationsEnabled', 'announcementActive', 'announcement',
      'adminWhatsapp', 'defaultCommissionPct', 'maxProductsPerShop',
      'requireOrderApproval', 'orderApprovalThreshold',
    ]
    const updates: Record<string, string> = {}
    for (const k of ALLOWED) {
      if (k in body) updates[k] = String(body[k])
    }
    for (const [key, value] of Object.entries(updates)) {
      await db.setting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      })
    }
    await writeAudit({
      actorId: admin.id, actorEmail: admin.email, actorRole: admin.role,
      action: 'platform.settings.update',
      targetType: 'setting',
      summary: `Super admin updated platform settings: ${Object.keys(updates).join(', ')}`,
      metadata: updates,
      req,
    })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}
