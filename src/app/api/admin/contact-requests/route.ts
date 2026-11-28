import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'
import { hasCapability } from '@/lib/auth/permissions'

/** GET /api/admin/contact-requests — inbox of prospective-seller messages. */
export async function GET(req: NextRequest) {
  try {
    await requireSuperAdmin()
    const { searchParams } = new URL(req.url)
    const status = searchParams.get('status') // new | read | replied | approved | rejected
    const items = await db.contactRequest.findMany({
      where: status && status !== 'all' ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      include: { city: { select: { name: true } } },
      take: 200,
    })
    return NextResponse.json(items.map((c) => ({
      ...c,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
      cityName: c.city?.name ?? null,
    })))
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}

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
