import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

// POST /api/cities/areas  { name, cityId, isActive?, sortOrder? }
export async function POST(req: NextRequest) {
  try {
    await requireSuperAdmin()
    const body = await req.json()
    const name = String(body.name || '').trim()
    const cityId = String(body.cityId || '').trim()
    if (!name || !cityId)
      return NextResponse.json({ error: 'Area name and cityId are required' }, { status: 400 })

    const city = await db.city.findUnique({ where: { id: cityId } })
    if (!city) return NextResponse.json({ error: 'City not found' }, { status: 400 })

    const nameSlug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    const suffix = Math.random().toString(36).slice(2, 5)
    const slug = city.slug + '-' + nameSlug + '-' + suffix

    const area = await db.area.create({
      data: {
        name,
        slug,
        cityId,
        isActive: body.isActive ?? true,
        sortOrder: Number(body.sortOrder || 0),
      },
    })
    return NextResponse.json(area, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}
