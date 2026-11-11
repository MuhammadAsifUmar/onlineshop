import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

const normalize = (r: any) => ({
  ...r,
  createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : String(r.createdAt),
})

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json()
  const existing = await db.review.findUnique({ where: { id } })
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  const data: any = {}
  for (const k of ['status', 'adminReply', 'title', 'body']) {
    if (k in body) data[k] = body[k]
  }
  const updated = await db.review.update({ where: { id }, data })
  return NextResponse.json(normalize(updated))
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await db.review.delete({ where: { id } }).catch(() => {})
  return NextResponse.json({ ok: true })
}
