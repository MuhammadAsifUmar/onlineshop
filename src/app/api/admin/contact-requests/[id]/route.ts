import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

/** PUT /api/admin/contact-requests/[id] — mark status / reply note. */
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireSuperAdmin()
    const { id } = await params
    const body = await req.json()
    const data: any = {}
    if (body.status) data.status = String(body.status)
    if (body.replyNote !== undefined) data.replyNote = String(body.replyNote || '')
    const updated = await db.contactRequest.update({ where: { id }, data })
    return NextResponse.json({ ...updated, createdAt: updated.createdAt.toISOString(), updatedAt: updated.updatedAt.toISOString() })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}
