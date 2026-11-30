import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

// GET /api/categories?shopId=...
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const shopId = searchParams.get('shopId')
  const where = shopId ? { shopId } : {}
  const cats = await db.category.findMany({ where, orderBy: { name: 'asc' } })
  return NextResponse.json(cats)
}

export async function POST(req: NextRequest) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const body = await req.json()
  const { name, shopId, icon } = body
  if (!name) return NextResponse.json({ error: 'Name required' }, { status: 400 })
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
  const existing = await db.category.findUnique({ where: { slug } })
  const finalSlug = existing ? `${slug}-${Date.now().toString(36).slice(-4)}` : slug
  const cat = await db.category.create({ data: { name, slug: finalSlug, shopId: shopId || null, icon: icon || null } })
  return NextResponse.json(cat, { status: 201 })
}
