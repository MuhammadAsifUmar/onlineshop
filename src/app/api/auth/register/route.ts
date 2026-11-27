import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { hashPassword, setSessionCookie, toAuthUser } from '@/lib/auth/session'

/**
 * POST /api/auth/register
 * Seller self-registration — a new shop owner signs up and creates their shop
 * in one step. They become a `shop_admin` scoped to that shop.
 *
 * Body:
 *   name, email, password, phone?
 *   shopName, shopDescription, shopColor?, shopTagline?
 *   cityId?  (the shop's physical city — powers "near you" + area filter)
 *
 * The first registered user automatically becomes super_admin (platform owner)
 * so the sandbox can be bootstrapped without a seed script. Every subsequent
 * registration is a shop_admin.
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

    // Validate city if provided
    if (cityId) {
      const city = await db.city.findUnique({ where: { id: cityId } })
      if (!city) return NextResponse.json({ error: 'Selected city not found' }, { status: 400 })
    }

    // The first user to register becomes the super admin (platform owner).
    // Every later registration is a shop_admin (seller).
    const userCount = await db.user.count()
    const role = userCount === 0 ? 'super_admin' : 'shop_admin'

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

    // Create user + shop together
    const user = await db.user.create({
      data: {
        name,
        email,
        phone,
        passwordHash: hashPassword(password),
        role,
        lastLoginAt: new Date(),
      },
    })

    let shop = null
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
        },
      })
    }

    const res = NextResponse.json(
      { user: toAuthUser(user, shop?.id ?? null), shop },
      { status: 201 }
    )
    setSessionCookie(res, user.id)
    return res
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Registration failed' }, { status: 500 })
  }
}
