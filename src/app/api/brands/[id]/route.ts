import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

// PUT /api/brands/[id]  (super admin only)
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireSuperAdmin()
    const { id } = await params
    const body = await req.json()
    const data: any = {}
    if (body.name !== undefined) data.name = String(body.name).trim()
    if (body.slug !== undefined) data.slug = String(body.slug).trim()
    if (body.logo !== undefined) data.logo = body.logo || null
    if (body.isActive !== undefined) data.isActive = !!body.isActive
    if (body.sortOrder !== undefined) data.sortOrder = Number(body.sortOrder)
    const brand = await db.brand.update({ where: { id }, data })
    return NextResponse.json(brand)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}

// DELETE /api/brands/[id]  (super admin only)
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireSuperAdmin()
    const { id } = await params
    await db.brand.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}
