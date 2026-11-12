import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

const normalize = (s: any) => ({
  ...s,
  createdAt: s.createdAt instanceof Date ? s.createdAt.toISOString() : String(s.createdAt),
})

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const existing = await db.socialLink.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const data: any = {}
  for (const k of ['platform', 'displayName', 'url', 'icon', 'isActive', 'sortOrder']) {
    if (k in body) data[k] = body[k]
  }
  if (typeof data.sortOrder === 'number') data.sortOrder = Number(data.sortOrder)

  const updated = await db.socialLink.update({ where: { id }, data })
  return NextResponse.json(normalize(updated))
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await db.socialLink.delete({ where: { id } }).catch(() => {})
  return NextResponse.json({ ok: true })
}
