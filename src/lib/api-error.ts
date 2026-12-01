import { NextResponse } from 'next/server'
import { AuthError } from '@/lib/auth/session'
import { ValidationError } from '@/lib/validation/schemas'

/**
 * Centralized API error handler. Every route handler should wrap its logic
 * in `apiErrorGuard(async () => { ... })` so all errors are handled uniformly:
 *
 *   - AuthError     → 401/403 with the error message
 *   - ValidationError → 400 with the field-level message
 *   - Everything else → 500 with a generic "internal error" (no stack trace leaked)
 *
 * Usage:
 *   export async function POST(req: NextRequest) {
 *     return apiErrorGuard(async () => {
 *       const body = validate(checkoutSchema, await req.json())
 *       // ... process ...
 *       return NextResponse.json({ ok: true })
 *     })
 *   }
 */
export async function apiErrorGuard<T>(
  fn: () => Promise<T>
): Promise<T | NextResponse> {
  try {
    return await fn()
  } catch (e: any) {
    // Auth errors (401/403) — safe to expose the message.
    if (e instanceof AuthError) {
      return NextResponse.json({ error: e.message }, { status: e.status })
    }
    // Validation errors (400) — safe to expose the field message.
    if (e instanceof ValidationError) {
      return NextResponse.json({ error: e.message }, { status: 400 })
    }
    // Stock conflict (409) — safe to expose the message.
    if (e?.message?.includes?.('Insufficient stock')) {
      return NextResponse.json({ error: e.message }, { status: 409 })
    }
    // Everything else — log internally, return generic 500.
    // Never expose internal error details, stack traces, or SQL errors to clients.
    console.error('[API ERROR]', e?.message || e)
    return NextResponse.json(
      { error: 'An internal error occurred. Please try again.' },
      { status: 500 }
    )
  }
}

/**
 * Standard JSON success response.
 * Usage: return apiSuccess({ data: products, total: 42 })
 */
export function apiSuccess(data: any, status = 200): NextResponse {
  return NextResponse.json(data, { status })
}
