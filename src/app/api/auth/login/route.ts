import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import {
  verifyPassword, setSessionCookie, toAuthUser, AuthError,
} from '@/lib/auth/session'
import {
  isLocked, lockoutRemainingMs, recordFailedLogin, recordSuccessfulLogin, writeAudit,
} from '@/lib/auth/server-permissions'

/**
 * POST /api/auth/login
 * Credential login for marketplace users (super admin + shop admins).
 *
 * Security:
 *   - 5 failed attempts → 15-minute lockout for that account.
 *   - Pending/rejected/suspended sellers cannot log in to /admin — they get
 *     a clear message explaining their status (and how to contact the owner).
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const email = String(body.email || '').trim().toLowerCase()
    const password = String(body.password || '')
    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 })
    }

    const user = await db.user.findUnique({ where: { email } })
    // Always return a generic "invalid email or password" so an attacker can't
    // enumerate which emails exist. (We still apply lockout to the real account.)
    const invalid = () => NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })

    if (!user || !user.passwordHash) return invalid()
    if (!user.isActive) {
      return NextResponse.json({ error: 'Your account has been deactivated. Contact the platform owner.' }, { status: 403 })
    }
    if (isLocked(user)) {
      const mins = Math.ceil(lockoutRemainingMs(user) / 60000)
      return NextResponse.json(
        { error: `Too many failed login attempts. This account is locked for ${mins} more minute${mins === 1 ? '' : 's'}.` },
        { status: 429 }
      )
    }

    if (!verifyPassword(password, user.passwordHash)) {
      await recordFailedLogin(user.id)
      await writeAudit({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.role,
        action: 'auth.login_failed',
        targetType: 'user',
        target: user.id,
        summary: `Failed login attempt for ${user.email}`,
        req,
      })
      return invalid()
    }

    // Password OK — but a non-approved shop_admin still can't enter /admin.
    if (user.role === 'shop_admin' && user.status !== 'approved') {
      const label =
        user.status === 'pending' ? 'Your seller account is pending approval by the platform owner. Please wait for the approval email/WhatsApp message.'
        : user.status === 'rejected' ? 'Your seller application was rejected. Contact the platform owner for details.'
        : user.status === 'suspended' ? 'Your seller account has been suspended. Contact the platform owner.'
        : 'Your seller account is not active.'
      return NextResponse.json({ error: label }, { status: 403 })
    }

    await recordSuccessfulLogin(user.id)
    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: user.role,
      action: 'auth.login_success',
      targetType: 'user',
      target: user.id,
      summary: `${user.email} signed in`,
      req,
    })

    // Resolve the seller's shop (if any) to send back for client-side routing.
    let shopId: string | null = null
    if (user.role === 'shop_admin') {
      const shop = await db.shop.findFirst({ where: { ownerId: user.id } })
      shopId = shop?.id ?? null
    }

    const res = NextResponse.json({ user: toAuthUser(user, shopId) })
    setSessionCookie(res, user.id)
    return res
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Login failed' }, { status: 500 })
  }
}
