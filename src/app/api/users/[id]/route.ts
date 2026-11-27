import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin, hashPassword } from '@/lib/auth/session'

// PUT /api/users/[id] — update role, isActive, name, phone, password (optional)
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireSuperAdmin()
    const { id } = await params
    const body = await req.json()
    const data: any = {}
    if (body.name !== undefined) data.name = String(body.name).trim()
    if (body.phone !== undefined) data.phone = body.phone ? String(body.phone) : null
    if (body.role !== undefined) {
      if (!['super_admin', 'shop_admin', 'customer'].includes(body.role))
        return NextResponse.json({ error: 'Invalid role' }, { status: 400 })
      data.role = body.role
    }
    if (body.isActive !== undefined) data.isActive = !!body.isActive
    if (body.password) {
      if (String(body.password).length < 6)
        return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 })
      data.passwordHash = hashPassword(String(body.password))
    }
    const user = await db.user.update({ where: { id }, data })
    return NextResponse.json({ id: user.id, email: user.email, role: user.role })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}

// DELETE /api/users/[id]
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireSuperAdmin()
    const { id } = await params
    await db.user.delete({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}
