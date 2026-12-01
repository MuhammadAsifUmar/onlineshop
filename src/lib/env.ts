/**
 * Production environment validation.
 *
 * In production, validates that critical environment variables are set. In
 * development, warns but allows missing vars (for local preview). Called
 * once at startup — failures throw (app won't start without required config).
 *
 * Required for production:
 *   - DATABASE_URL: Postgres connection string (SQLite OK for dev, not prod)
 *   - MP_SESSION_SECRET: HMAC signing key for session cookies
 *
 * Optional but recommended:
 *   - NEXT_PUBLIC_SITE_URL: canonical site URL for SEO/links
 *   - NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY: if using Supabase Auth
 */

const REQUIRED_PROD: Array<{ key: string; description: string }> = [
  { key: 'DATABASE_URL', description: 'Postgres connection string (use SQLite only in dev)' },
  { key: 'MP_SESSION_SECRET', description: 'Session cookie signing key (any random string)' },
]

const OPTIONAL: Array<{ key: string; description: string }> = [
  { key: 'NEXT_PUBLIC_SITE_URL', description: 'Canonical site URL (https://store.asifumar.dev)' },
  { key: 'NEXT_PUBLIC_SUPABASE_URL', description: 'Supabase project URL (if using Supabase Auth)' },
  { key: 'NEXT_PUBLIC_SUPABASE_ANON_KEY', description: 'Supabase anon key (if using Supabase Auth)' },
  { key: 'SUPABASE_SERVICE_ROLE_KEY', description: 'Supabase service role key (for admin operations)' },
  { key: 'ENABLE_DEMO_MODE', description: 'Allow unauthenticated access (dev only — never in prod)' },
]

export function validateEnv(): { ok: boolean; errors: string[]; warnings: string[] } {
  const errors: string[] = []
  const warnings: string[] = []
  const isProd = process.env.NODE_ENV === 'production'

  if (isProd) {
    for (const { key, description } of REQUIRED_PROD) {
      if (!process.env[key]) {
        errors.push(`Missing required env var: ${key} — ${description}`)
      }
    }
    // SQLite is not allowed in production.
    if (process.env.DATABASE_URL?.startsWith('file:')) {
      errors.push('DATABASE_URL is SQLite (file:). Production must use Postgres (postgresql:).')
    }
    // Demo mode must NEVER be enabled in production.
    if (process.env.ENABLE_DEMO_MODE === 'true') {
      errors.push('ENABLE_DEMO_MODE is true in production — this is a security risk. Set it to false.')
    }
    // Warn about weak session secrets.
    if (process.env.MP_SESSION_SECRET && process.env.MP_SESSION_SECRET.length < 16) {
      warnings.push('MP_SESSION_SECRET is short (<16 chars) — use a longer random string.')
    }
  }

  for (const { key, description } of OPTIONAL) {
    if (!process.env[key]) {
      warnings.push(`Optional env var not set: ${key} — ${description}`)
    }
  }

  return { ok: errors.length === 0, errors, warnings }
}

/**
 * Call at app startup. In production, throws if required vars are missing.
 * In development, just warns. Safe to call multiple times.
 */
export function assertEnv(): void {
  const { ok, errors, warnings } = validateEnv()
  for (const w of warnings) console.warn(`[ENV WARNING] ${w}`)
  if (!ok) {
    for (const e of errors) console.error(`[ENV ERROR] ${e}`)
    if (process.env.NODE_ENV === 'production') {
      throw new Error(`Environment validation failed:\n${errors.join('\n')}`)
    }
  }
}
