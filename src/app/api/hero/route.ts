import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

// GET /api/hero — list hero slides. ?all=true returns all (admin); default returns only active.
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const all = searchParams.get('all') === 'true'
  const slides = await db.heroSlide.findMany({
    where: all ? {} : { isActive: true },
    orderBy: { order: 'asc' },
  })
  return NextResponse.json(slides)
}

// POST /api/hero — create a hero slide (admin)
export async function POST(req: NextRequest) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const body = await req.json()
  const { title, subtitle, image, ctaText, ctaLink, order, isActive, bgColor } = body
  if (!title || !image) {
    return NextResponse.json({ error: 'Title and image are required' }, { status: 400 })
  }
  const slide = await db.heroSlide.create({
    data: {
      title,
      subtitle: subtitle || '',
      image,
      ctaText: ctaText || 'Shop Now',
      ctaLink: ctaLink || '/',
      order: Number(order || 0),
      isActive: isActive ?? true,
      bgColor: bgColor || '#fef3c7',
    },
  })
  return NextResponse.json(slide, { status: 201 })
}
