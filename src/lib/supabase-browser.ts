/**
 * Browser-safe Supabase client.
 *
 * This file has NO imports from next/headers, so it can be safely imported
 * from client components ('use client').
 *
 * For server-side operations, use '@/lib/supabase-server' instead.
 */

import { createBrowserClient as ssrCreateBrowser } from '@supabase/ssr'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

/** Browser-safe check: is Supabase configured with real credentials? */
export function isSupabaseConfiguredSafe(): boolean {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return false
  if (SUPABASE_URL === 'https://your-project.supabase.co') return false
  if (SUPABASE_ANON_KEY.startsWith('your-')) return false
  return true
}

/** Browser client — for 'use client' components. Uses anon key + user session. */
export function createBrowserClient() {
  if (!isSupabaseConfiguredSafe()) return null
  return ssrCreateBrowser(SUPABASE_URL!, SUPABASE_ANON_KEY!)
}
