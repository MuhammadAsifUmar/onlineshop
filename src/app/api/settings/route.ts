import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser } from '@/lib/auth/session'
import { requireSuperAdmin } from '@/lib/auth/session'
import { cached, invalidateCachePrefix } from '@/lib/cache'

/**
 * Settings public allowlist — only these keys are returned to the storefront.
 * Any key NOT in this list is considered private/admin-only and is only
 * returned when the caller is an authenticated super admin.
 *
 * This prevents accidental exposure of secrets, credentials, or internal
 * configuration through the public settings endpoint.
 */
const PUBLIC_SETTINGS_KEYS = new Set([
  'storeName',
  'storeTagline',
  'storeLogo',
  'storeBanner',
  'currency',
  'announcementActive',
  'announcement',
  'footerTag',
  'footerAbout',
  'footerEmail',
  'footerPhone',
  'footerAddress',
  'socialWhatsapp',
  'shippingFlatRate',
  'shippingFreeThreshold',
  // Platform settings that are safe to expose (used by storefront)
  'maintenanceMode',
  'registrationsEnabled',
])

// GET /api/settings — return settings as a key-value map (cached 10s)
// Public callers get ONLY the allowlisted keys. Super admin gets ALL keys.
export async function GET() {
  const me = await getCurrentUser()
  const isAdmin = me?.role === 'super_admin'

  const map = await cached(isAdmin ? 'settings-admin' : 'settings-public', 10_000, async () => {
    const rows = await db.setting.findMany()
    const m: Record<string, string> = {}
    for (const r of rows) {
      // Public callers: only allowlisted keys. Admin: all keys.
      if (isAdmin || PUBLIC_SETTINGS_KEYS.has(r.key)) {
        m[r.key] = r.value
      }
    }
    return m
  })
  return NextResponse.json(map)
}

// PUT /api/settings — upsert a batch of settings (admin). Body: { key: value, ... }
export async function PUT(req: NextRequest) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const body = (await req.json()) as Record<string, string>
  for (const [key, value] of Object.entries(body)) {
    await db.setting.upsert({
      where: { key },
      update: { value: String(value) },
      create: { key, value: String(value) },
    })
  }
  invalidateCachePrefix('settings')
  return NextResponse.json({ ok: true })
}
