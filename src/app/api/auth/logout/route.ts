import { NextResponse } from 'next/server'
import { clearSessionCookie } from '@/lib/auth/session'

/** POST /api/auth/logout — clear the marketplace session cookie. */
export async function POST() {
  const res = NextResponse.json({ ok: true })
  clearSessionCookie(res)
  return res
}
