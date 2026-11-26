import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

export const runtime = 'nodejs'

/**
 * POST /api/newsletter — subscribe an email address.
 * Public endpoint (storefront). Dedupes by email; reactivates unsubscribed users.
 * Body: { email, name?, source? }
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { email?: string; name?: string; source?: string }
    const email = (body.email ?? '').trim().toLowerCase()
    const name = (body.name ?? '').trim() || null
    const source = (body.source ?? 'home').trim() || 'home'

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 })
    }

    const existing = await db.subscriber.findUnique({ where: { email } })
    if (existing) {
      if (!existing.isActive) {
        await db.subscriber.update({ where: { email }, data: { isActive: true } })
        return NextResponse.json({ ok: true, message: 'Welcome back — you are subscribed again.' })
      }
      return NextResponse.json({ ok: true, message: 'You are already on the list. Thank you!' })
    }

    await db.subscriber.create({ data: { email, name, source } })
    return NextResponse.json({ ok: true, message: 'Subscribed! Welcome to the family.' })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    console.error('[newsletter] failed:', message)
    return NextResponse.json({ error: 'Could not subscribe right now. Please try again.' }, { status: 500 })
  }
}

/**
 * GET /api/newsletter — admin: list subscribers.
 */
export async function GET() {
  const subscribers = await db.subscriber.findMany({ orderBy: { createdAt: 'desc' } })
  return NextResponse.json(subscribers)
}
