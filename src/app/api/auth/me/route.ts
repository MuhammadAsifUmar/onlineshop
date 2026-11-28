import { NextResponse } from 'next/server'
import { getCurrentUser, toAuthUser } from '@/lib/auth/session'
import { db } from '@/lib/db'

/**
 * GET /api/auth/me — the currently signed-in marketplace user (or null).
 * Also returns:
 *   shop           — the seller's shop (if they're a shop_admin)
 *   needsBootstrap — true when NO users exist yet (the very first visitor can
 *                    register and become the super admin). Drives the admin
 *                    "open for first setup" state.
 */
export async function GET() {
  const user = await getCurrentUser()
  if (!user) {
    const anyUsers = await db.user.count()
    return NextResponse.json({ user: null, shop: null, needsBootstrap: anyUsers === 0 })
  }

  let shop: { id: string; name: string; slug: string; logo: string; color: string } | null = null
  if (user.role === 'shop_admin') {
    shop = await db.shop.findFirst({
      where: { ownerId: user.id },
      select: { id: true, name: true, slug: true, color: true, logo: true },
    })
  }
  return NextResponse.json({ user: toAuthUser(user, shop?.id ?? null), shop, needsBootstrap: false })
}
