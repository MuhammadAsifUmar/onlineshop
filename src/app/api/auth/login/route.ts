import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { verifyPassword, setSessionCookie, toAuthUser } from '@/lib/auth/session'

/**
 * POST /api/auth/login
 * Credential login for marketplace users (super admin + shop admins).
 * Sets an httpOnly signed session cookie on success.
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
    if (!user || !user.passwordHash) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }
    if (!user.isActive) {
      return NextResponse.json({ error: 'Your account has been deactivated' }, { status: 403 })
    }
    if (!verifyPassword(password, user.passwordHash)) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
    }

    await db.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } })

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
