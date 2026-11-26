import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'

/**
 * Middleware for Asif's Brothers Store.
 *
 * Responsibilities:
 *   1. Refresh the Supabase auth session on every request (so users stay logged in).
 *   2. Guard /admin (and legacy /?view=admin) — redirect to /login if not authenticated.
 *   3. Allow /login to redirect to /admin if already authenticated (avoid double-login).
 *
 * NOTE: This only activates when Supabase is configured (real env vars).
 * Before that, the app runs in demo mode with no auth enforced.
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

const isConfigured =
  !!SUPABASE_URL &&
  !!SUPABASE_ANON_KEY &&
  SUPABASE_URL !== 'https://your-project.supabase.co' &&
  !SUPABASE_ANON_KEY.startsWith('your-')

export async function proxy(request: NextRequest) {
  // If Supabase isn't configured yet, skip all auth (demo mode).
  if (!isConfigured) return NextResponse.next()

  const response = NextResponse.next()

  // Create a Supabase client that reads + writes cookies via the response.
  const supabase = createServerClient(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() {
        return request.cookies.getAll()
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options)
        })
      },
    },
  })

  // Refresh the user's session. getUser() validates the JWT server-side.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { pathname, searchParams } = request.nextUrl
  // /admin is the real admin area; /?view=admin is the legacy entry (page.tsx redirects it).
  const isAdmin =
    pathname.startsWith('/admin') ||
    (pathname === '/' && searchParams.get('view') === 'admin')
  const isLogin = pathname === '/login'

  // Not logged in + trying to reach admin → redirect to login.
  if (isAdmin && !user) {
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = '/login'
    loginUrl.search = ''
    return NextResponse.redirect(loginUrl)
  }

  // Logged in + on /login → redirect to admin (avoid double-login).
  if (isLogin && user) {
    const adminUrl = request.nextUrl.clone()
    adminUrl.pathname = '/admin'
    adminUrl.search = ''
    return NextResponse.redirect(adminUrl)
  }

  return response
}

export const config = {
  // Run on the storefront home, the /admin area, and /login.
  // Skip _next/static, _next/image, favicon, and image/file assets.
  matcher: ['/', '/admin', '/login', '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
}
