import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

// GET /api/cities?active=true  → cities with their areas + shop counts
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const activeOnly = searchParams.get('active') === 'true'

  // First-run: seed a default set of Pakistani cities + popular areas so the
  // storefront city selector and the seller registration form are never empty.
  const count = await db.city.count()
  if (count === 0) {
    const defaults: { name: string; areas: string[] }[] = [
      { name: 'Karachi', areas: ['Saddar', 'Gulshan-e-Iqbal', 'Clifton', 'Nazimabad', 'Korangi', 'Malir'] },
      { name: 'Lahore', areas: ['Gulberg', 'Model Town', 'DHA', 'Johar Town', 'Wapda Town', 'Cantt'] },
      { name: 'Islamabad', areas: ['F-7', 'F-8', 'G-9', 'G-10', 'I-8', 'Bahria Town'] },
      { name: 'Rawalpindi', areas: ['Saddar', 'Commercial Market', 'Westridge', 'Pindi Cantt'] },
      { name: 'Peshawar', areas: ['Saddar', 'Hayatabad', 'Cantt', 'University Town', 'Charsadda Road'] },
      { name: 'Faisalabad', areas: ['D Ground', 'Gulistan Colony', 'Madina Town', 'People Colony'] },
      { name: 'Multan', areas: ['Bosan Road', 'Cantt', 'Gulgasht Colony', 'BZU'] },
      { name: 'Quetta', areas: ['Cantt', 'Jinnah Town', 'Airport Road', 'Sariab'] },
      { name: 'Charsadda', areas: ['Bacha Khan Chowk', 'Shabqadar', 'Tangi', 'Madyan'] },
      { name: 'Mardan', areas: ['Cantt', 'Takht Bhai', 'Rustam', 'Shergarh'] },
    ]
    for (let i = 0; i < defaults.length; i++) {
      const d = defaults[i]
      const slug = d.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      await db.city.create({
        data: {
          name: d.name,
          slug,
          isActive: true,
          sortOrder: i,
          areas: {
            create: d.areas.map((n, ai) => ({
              name: n,
              slug: `${slug}-${n.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${ai}`,
              isActive: true,
              sortOrder: ai,
            })),
          },
        },
      })
    }
  }

  const cities = await db.city.findMany({
    where: activeOnly ? { isActive: true } : undefined,
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: { areas: { where: activeOnly ? { isActive: true } : undefined, orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] } },
  })

  const withCounts = await Promise.all(
    cities.map(async (c) => ({
      ...c,
      shopCount: await db.shop.count({ where: { cityId: c.id, isActive: true } }),
    }))
  )
  return NextResponse.json(withCounts)
}

// POST /api/cities  { name, slug?, isActive?, sortOrder?, areaNames?: string[] }
export async function POST(req: NextRequest) {
  try {
    await requireSuperAdmin()
    const body = await req.json()
    const name = String(body.name || '').trim()
    if (!name) return NextResponse.json({ error: 'City name is required' }, { status: 400 })
    const slug =
      String(body.slug || '').trim() ||
      name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

    const areaNames: string[] = Array.isArray(body.areaNames)
      ? body.areaNames.map((a: any) => String(a).trim()).filter(Boolean)
      : []

    const city = await db.city.create({
      data: {
        name,
        slug,
        isActive: body.isActive ?? true,
        sortOrder: Number(body.sortOrder || 0),
        areas: {
          create: areaNames.map((n, i) => ({
            name: n,
            slug: `${slug}-${n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')}-${i}`,
            isActive: true,
            sortOrder: i,
          })),
        },
      },
      include: { areas: true },
    })
    return NextResponse.json(city, { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}
