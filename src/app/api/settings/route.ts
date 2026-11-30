import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'
import { cached, invalidateCachePrefix } from '@/lib/cache'

// GET /api/settings — return settings as a key-value map (cached 10s)
export async function GET() {
  const map = await cached('settings', 10_000, async () => {
    const rows = await db.setting.findMany()
    const m: Record<string, string> = {}
    for (const r of rows) m[r.key] = r.value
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
