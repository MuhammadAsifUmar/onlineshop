import { NextResponse } from 'next/server'

/**
 * Middleware for Asif's Brothers Store.
 *
 * Authentication is handled by the server-side Prisma session cookie and
 * route handlers. This proxy intentionally does not enforce Supabase auth.
 */

export function proxy() {
  // Authentication is handled by the server-side Prisma session cookie in
  // AdminApp and the /api/auth routes. Do not use Supabase middleware here:
  // it would treat the separate Supabase JWT session as authoritative and can
  // redirect /admin <-> /login in a loop.
  return NextResponse.next()
}

export const config = {
  // Run on the storefront home, the /admin area, and /login.
  // Skip _next/static, _next/image, favicon, and image/file assets.
  matcher: ['/', '/admin', '/login', '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
}
