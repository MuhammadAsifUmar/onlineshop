import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

// GET /api/brands?active=true
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const activeOnly = searchParams.get('active') === 'true'

  const brands = await db.brand.findMany({
    where: activeOnly ? { isActive: true } : undefined,
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  })

  // attach product counts
  const withCounts = await Promise.all(
    brands.map(async (b) => ({
      ...b,
      productCount: await db.product.count({ where: { brandId: b.id, isActive: true } }),
    }))
  )
  return NextResponse.json(withCounts)
}

// POST /api/brands  (super admin only)
export async function POST(req: NextRequest) {
  try {
    await requireSuperAdmin()
    const body = await req.json()
    const name = String(body.name || '').trim()
    if (!name) return NextResponse.json({ error: 'Brand name is required' }, { status: 400 })
    const slug =
      String(body.slug || '').trim() ||
      name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    const brand = await db.brand.create({
      data: {
        name,
        slug,
        logo: body.logo || null,
        isActive: body.isActive ?? true,
        sortOrder: Number(body.sortOrder || 0),
      },
    })
    return NextResponse.json(brand, { status: 201 })
  } catch (e: any) {
    const status = e?.status || 500
    return NextResponse.json({ error: e.message }, { status })
  }
}
