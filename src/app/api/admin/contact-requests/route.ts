import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'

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
