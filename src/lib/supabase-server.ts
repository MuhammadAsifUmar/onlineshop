/**
 * SERVER-ONLY Supabase client.
 *
 * This file imports next/headers — it MUST NOT be imported from client components.
 * Use this in: route handlers, server components, server actions, middleware.
 *
 * For client components, use createBrowserClient from '@/lib/supabase-browser' instead.
 */

import { createServerClient as ssrCreateServer } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

/** True when real Supabase env vars are configured (auth enabled). */
export const isSupabaseConfigured = (): boolean =>
  !!SUPABASE_URL &&
  !!SUPABASE_ANON_KEY &&
  SUPABASE_URL !== 'https://your-project.supabase.co' &&
  !SUPABASE_ANON_KEY.startsWith('your-')

/**
 * Server client — for server components & route handlers.
 * Reads/writes auth cookies so the user's session persists across requests.
 */
export async function createServerClient() {
  if (!isSupabaseConfigured()) return null
  const cookieStore = await cookies()
  return ssrCreateServer(SUPABASE_URL!, SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        } catch {
          // The setAll was called from a Server Component (read-only).
          // Safe to ignore — middleware refreshes the session.
        }
      },
    },
  })
}

/**
 * Admin client — bypasses RLS using the service_role key.
 * SERVER-ONLY. Never import this from a client component.
 * Used for: privileged operations like seeding the first admin user.
 */
export function createAdminClient() {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return null
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}
