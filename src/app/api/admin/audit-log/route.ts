import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

/** GET /api/admin/audit-log — the privileged-action audit trail (super admin only). */
export async function GET(req: NextRequest) {
  try {
    await requireSuperAdmin()
    const { searchParams } = new URL(req.url)
    const action = searchParams.get('action')
    const take = Math.min(Number(searchParams.get('limit') || '100'), 500)
    const items = await db.auditLog.findMany({
      where: action ? { action } : undefined,
      orderBy: { createdAt: 'desc' },
      take,
    })
    return NextResponse.json(items.map((l) => ({
      ...l,
      createdAt: l.createdAt.toISOString(),
    })))
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}
