import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin, hashPassword } from '@/lib/auth/session'
import { DEFAULT_SELLER_CAPABILITIES } from '@/lib/auth/permissions'

/**
 * GET /api/users — list every marketplace user (super admin + shop_admins).
 * Super admin only. Includes the seller's shop, status + parsed permissions.
 */
export async function GET() {
  try {
    await requireSuperAdmin()
    const users = await db.user.findMany({ orderBy: [{ createdAt: 'desc' }] })
    const shops = await db.shop.findMany({ where: { ownerId: { not: null } } })
    const shopByOwner = new Map(shops.map((s) => [s.ownerId, {
      id: s.id, name: s.name, slug: s.slug, status: s.status,
    }]))
    const out = users.map((u) => {
      let permissions: string[] = []
      try { permissions = JSON.parse(u.permissions || '[]') } catch { permissions = [] }
      return {
        id: u.id, email: u.email, name: u.name, phone: u.phone, role: u.role,
        isActive: u.isActive,
        status: u.status,
        rejectionReason: u.rejectionReason,
        approvedAt: u.approvedAt ? u.approvedAt.toISOString() : null,
        permissions,
        lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
        createdAt: u.createdAt instanceof Date ? u.createdAt.toISOString() : String(u.createdAt),
        shop: u.role === 'shop_admin' ? shopByOwner.get(u.id) ?? null : null,
      }
    })
    return NextResponse.json(out)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}

/**
 * POST /api/users — super admin creates a marketplace user (seller or staff).
 * Body: { name, email, password, role, phone?, shopId?, isActive?, status? }
 * New sellers created by the super admin default to status=approved.
 */
export async function POST(req: NextRequest) {
  try {
    await requireSuperAdmin()
    const body = await req.json()
    const name = String(body.name || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    const password = String(body.password || '')
    const role = String(body.role || 'shop_admin')
    if (!name || !email || !password) {
      return NextResponse.json({ error: 'Name, email and password are required' }, { status: 400 })
    }
    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 })
    }
    if (!['super_admin', 'shop_admin', 'customer'].includes(role)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 })
    }
    const existing = await db.user.findUnique({ where: { email } })
    if (existing) return NextResponse.json({ error: 'Email already in use' }, { status: 409 })

    const user = await db.user.create({
      data: {
        name, email,
        phone: body.phone ? String(body.phone) : null,
        passwordHash: hashPassword(password),
        role,
        isActive: body.isActive ?? true,
        status: body.status || 'approved',
        approvedAt: new Date(),
        permissions: role === 'shop_admin' ? JSON.stringify(DEFAULT_SELLER_CAPABILITIES) : '[]',
      },
    })
    return NextResponse.json({ id: user.id, email: user.email, role: user.role }, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}
