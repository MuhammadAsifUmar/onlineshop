/**
 * Browser-safe Supabase helpers.
 * This file has NO imports from next/headers, so it can be safely imported
 * from client components. The full client (with cookies) lives in supabase.ts
 * and is server-only.
 */

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

/** Browser-safe check: is Supabase configured with real credentials? */
export function isSupabaseConfiguredSafe(): boolean {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return false
  if (SUPABASE_URL === 'https://your-project.supabase.co') return false
  if (SUPABASE_ANON_KEY.startsWith('your-')) return false
  return true
}

/** The configured Supabase URL (or null). Useful for redirects. */
export function getSupabaseUrl(): string | null {
  return isSupabaseConfiguredSafe() ? SUPABASE_URL! : null
}
