import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'
import { writeAudit } from '@/lib/auth/server-permissions'
import { ALL_CAPABILITIES, DEFAULT_SELLER_CAPABILITIES } from '@/lib/auth/permissions'

/**
 * PUT /api/admin/permissions?userId=...
 * Super admin edits a user's granular capabilities (the RBAC matrix).
 *   Body: { permissions: string[] }  — the full new set of capability keys.
 * Also used to reset to defaults: { reset: true }
 */
export async function PUT(req: NextRequest) {
  try {
    const admin = await requireSuperAdmin()
    const { searchParams } = new URL(req.url)
    const userId = searchParams.get('userId') || ''
    if (!userId) return NextResponse.json({ error: 'userId is required' }, { status: 400 })

    const user = await db.user.findUnique({ where: { id: userId } })
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })
    if (user.role === 'super_admin') return NextResponse.json({ error: 'Super admin always has all capabilities' }, { status: 400 })

    const body = await req.json()
    let perms: string[]
    if (body.reset) {
      perms = DEFAULT_SELLER_CAPABILITIES
    } else if (Array.isArray(body.permissions)) {
      // sanitize to only known capabilities
      perms = body.permissions.filter((p: any) => typeof p === 'string' && (ALL_CAPABILITIES as string[]).includes(p))
    } else {
      return NextResponse.json({ error: 'permissions[] or reset:true is required' }, { status: 400 })
    }

    const before = user.permissions
    await db.user.update({ where: { id: userId }, data: { permissions: JSON.stringify(perms) } })

    await writeAudit({
      actorId: admin.id, actorEmail: admin.email, actorRole: admin.role,
      action: 'permission.update',
      targetType: 'user', target: userId,
      summary: `Updated capabilities for ${user.email}: ${perms.length} granted`,
      metadata: { before, after: perms },
      req,
    })

    return NextResponse.json({ ok: true, permissions: perms })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}
