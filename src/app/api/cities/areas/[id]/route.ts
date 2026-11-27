import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

// PUT /api/cities/areas/[id]
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireSuperAdmin()
    const { id } = await params
    const body = await req.json()
    const data: any = {}
    if (body.name !== undefined) data.name = String(body.name).trim()
    if (body.isActive !== undefined) data.isActive = !!body.isActive
    if (body.sortOrder !== undefined) data.sortOrder = Number(body.sortOrder)
    const area = await db.area.update({ where: { id }, data })
    return NextResponse.json(area)
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}

// DELETE /api/cities/areas/[id]
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireSuperAdmin()
    const { id } = await params
    await db.area.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}
