import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword, setSessionCookie, toAuthUser } from '@/lib/auth/session'
import { DEFAULT_SELLER_CAPABILITIES } from '@/lib/auth/permissions'
import { writeAudit } from '@/lib/auth/server-permissions'

/**
 * POST /api/auth/register
 * Seller self-registration — a new shop owner signs up and creates their shop
 * in one step.
 *
 * Approval workflow:
 *   - The first registered user becomes `super_admin` with status `approved`
 *     (bootsraps the platform owner — no approval needed).
 *   - Every later registration becomes a `shop_admin` with status `pending`.
 *     They CANNOT log in to /admin until the super admin approves them.
 *     On approval they get the default seller capabilities and a live shop.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const name = String(body.name || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    const password = String(body.password || '')
    const phone = String(body.phone || '').trim() || null
    const shopName = String(body.shopName || '').trim()
    const shopDescription = String(body.shopDescription || '').trim()
    const shopColor = String(body.shopColor || '#f59e0b')
    const shopTagline = String(body.shopTagline || '').trim() || null
    const cityId = String(body.cityId || '').trim() || null

    if (!name || !email || !password) {
      return NextResponse.json({ error: 'Name, email and password are required' }, { status: 400 })
    }
    if (password.length < 6) {
      return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 })
    }
    if (!shopName || !shopDescription) {
      return NextResponse.json(
        { error: 'Shop name and description are required to open a store' },
        { status: 400 }
      )
    }

    // Email uniqueness
    const existing = await db.user.findUnique({ where: { email } })
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 })
    }

    // Determine first-user status early (used by the registrations gate below).
    const userCount = await db.user.count()
    const isFirst = userCount === 0

    // Platform control: super admin can disable new seller registrations.
    if (!isFirst) {
      const regSetting = await db.setting.findUnique({ where: { key: 'registrationsEnabled' } })
      if (regSetting?.value === 'false') {
        return NextResponse.json(
          { error: 'New seller registrations are currently paused by the platform owner. Please contact us via the Contact page to apply.' },
          { status: 403 }
        )
      }
    }

    // Validate city if provided
    if (cityId) {
      const city = await db.city.findUnique({ where: { id: cityId } })
      if (!city) return NextResponse.json({ error: 'Selected city not found' }, { status: 400 })
    }

    // The first user to register becomes the super admin (platform owner) — approved.
    // Every later registration is a shop_admin with status "pending" (needs approval).
    const role = isFirst ? 'super_admin' : 'shop_admin'
    const status = isFirst ? 'approved' : 'pending'
    const permissions = isFirst ? '[]' : JSON.stringify(DEFAULT_SELLER_CAPABILITIES)

    // Build a unique shop slug
    let slug = shopName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
    if (!slug) slug = `shop-${Date.now().toString(36)}`
    let finalSlug = slug
    while (await db.shop.findUnique({ where: { slug: finalSlug } })) {
      finalSlug = `${slug}-${Math.random().toString(36).slice(2, 6)}`
    }

    // Create user + shop together. For the first user (super admin), no shop is
    // created — they own the platform, not a single shop.
    const user = await db.user.create({
      data: {
        name,
        email,
        phone,
        passwordHash: hashPassword(password),
        role,
        status,
        approvedAt: isFirst ? new Date() : null,
        permissions,
        lastLoginAt: new Date(),
      },
    })

    let shop: any = null
    if (role === 'shop_admin') {
      shop = await db.shop.create({
        data: {
          name: shopName,
          slug: finalSlug,
          description: shopDescription,
          color: shopColor,
          tagline: shopTagline,
          logo: '/products/shop-logo.png',
          banner: '/products/shop-banner.png',
          ownerId: user.id,
          cityId,
          // Shop stays pending too — only goes live (isActive=true, status=approved)
          // when the super admin approves the seller.
          status: 'pending',
          isActive: false,
        },
      })
    }

    await writeAudit({
      actorId: user.id,
      actorEmail: user.email,
      actorRole: role,
      action: isFirst ? 'super_admin.bootstrap' : 'seller.register',
      targetType: 'user',
      target: user.id,
      summary: isFirst
        ? `Super admin account bootstrapped: ${user.email}`
        : `New seller registered: ${user.email} (shop "${shopName}") — pending approval`,
      metadata: { email, shopName, cityId, role, status },
      req,
    })

    const res = NextResponse.json(
      {
        user: toAuthUser(user, shop?.id ?? null),
        shop,
        message: isFirst
          ? 'Welcome, platform owner. Your account is ready.'
          : 'Registration received. Your seller account is pending approval by the platform owner. We will contact you via WhatsApp shortly.',
      },
      { status: 201 }
    )
    // Only set the session cookie for the first (auto-approved) super admin.
    // Pending sellers should NOT get a session — they can't enter /admin yet.
    if (isFirst) setSessionCookie(res, user.id)
    return res
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Registration failed' }, { status: 500 })
  }
}
