import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

// PUT /api/tags/[id] — update a tag (admin)
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const { id } = await params
  const body = await req.json()

  const data: Record<string, unknown> = {}
  if (body.label !== undefined) {
    const label = String(body.label).trim()
    if (!label) return NextResponse.json({ error: 'Label is required' }, { status: 400 })
    data.label = label
  }
  if (body.text !== undefined) data.text = String(body.text).trim()
  if (body.icon !== undefined) data.icon = String(body.icon)
  if (body.color !== undefined) data.color = String(body.color)
  if (body.location !== undefined) data.location = String(body.location)
  if (body.link !== undefined) data.link = body.link ? String(body.link).trim() : null
  if (body.isActive !== undefined) data.isActive = Boolean(body.isActive)
  if (body.sortOrder !== undefined) data.sortOrder = Number(body.sortOrder) || 0
  if (body.key !== undefined) {
    const key = body.key ? String(body.key).trim().toLowerCase().replace(/\s+/g, '-') : null
    if (key) {
      const existing = await db.siteTag.findFirst({ where: { key, NOT: { id } } })
      if (existing) {
        return NextResponse.json(
          { error: `The key "${key}" is already used by another tag.` },
          { status: 409 }
        )
      }
    }
    data.key = key
  }

  const tag = await db.siteTag.update({ where: { id }, data }).catch(() => null)
  if (!tag) return NextResponse.json({ error: 'Tag not found' }, { status: 404 })
  return NextResponse.json(tag)
}

// DELETE /api/tags/[id] — remove a tag (admin)
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const { id } = await params
  const tag = await db.siteTag.delete({ where: { id } }).catch(() => null)
  if (!tag) return NextResponse.json({ error: 'Tag not found' }, { status: 404 })
  return NextResponse.json({ ok: true })
}
