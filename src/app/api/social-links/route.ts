import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

const normalize = (s: any) => ({
  ...s,
  createdAt: s.createdAt instanceof Date ? s.createdAt.toISOString() : String(s.createdAt),
})

// GET /api/social-links — list. ?active=true returns only active (for storefront footer).
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const onlyActive = searchParams.get('active') === 'true'
  const links = await db.socialLink.findMany({
    where: onlyActive ? { isActive: true } : {},
    orderBy: { sortOrder: 'asc' },
  })
  return NextResponse.json(links.map(normalize))
}

// POST /api/social-links — create
export async function POST(req: NextRequest) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const body = await req.json()
  const { platform, displayName, url, icon, isActive, sortOrder } = body
  if (!platform || !displayName) {
    return NextResponse.json({ error: 'platform and displayName are required' }, { status: 400 })
  }
  const existing = await db.socialLink.findUnique({ where: { platform } })
  if (existing) {
    return NextResponse.json({ error: 'A link for this platform already exists' }, { status: 409 })
  }
  const link = await db.socialLink.create({
    data: {
      platform,
      displayName,
      url: url || '',
      icon: icon || null,
      isActive: !!isActive,
      sortOrder: Number(sortOrder || 0),
    },
  })
  return NextResponse.json(normalize(link), { status: 201 })
}
