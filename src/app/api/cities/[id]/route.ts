import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

// PUT /api/cities/[id]  { name?, isActive?, sortOrder? }
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireSuperAdmin()
    const { id } = await params
    const body = await req.json()
    const data: any = {}
    if (body.name !== undefined) data.name = String(body.name).trim()
    if (body.isActive !== undefined) data.isActive = !!body.isActive
    if (body.sortOrder !== undefined) data.sortOrder = Number(body.sortOrder)
    const city = await db.city.update({ where: { id }, data, include: { areas: true } })
    return NextResponse.json(city)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}

// DELETE /api/cities/[id]  (cascades to areas)
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireSuperAdmin()
    const { id } = await params
    await db.city.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}
