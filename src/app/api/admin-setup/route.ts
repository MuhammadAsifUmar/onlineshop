import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/auth/supabase-server'
import { requireSuperAdmin } from '@/lib/auth/session'

/**
 * POST /api/admin-setup
 * Seeds the FIRST admin user (the one matching ADMIN_SEED_EMAIL env var).
 * Idempotent — safe to call multiple times.
 *
 * Security: requires the service_role key to be configured, AND can only
 * create the user matching ADMIN_SEED_EMAIL (so a leaked endpoint can't
 * create arbitrary admins). The user gets a magic-link email to set their
 * password / log in for the first time.
 *
 * Call this ONCE after configuring Supabase, then delete or ignore it.
 */
export async function POST() {
  try { await requireSuperAdmin() } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e?.status || 401 }) }
  const adminClient = createAdminClient()
  if (!adminClient) {
    return NextResponse.json(
      { error: 'Supabase service_role key not configured. Set SUPABASE_SERVICE_ROLE_KEY in .env.' },
      { status: 500 }
    )
  }

  const seedEmail = process.env.ADMIN_SEED_EMAIL
  if (!seedEmail) {
    return NextResponse.json(
      { error: 'ADMIN_SEED_EMAIL not set in .env. Set it to your admin email address.' },
      { status: 400 }
    )
  }

  // Check if user already exists
  const { data: existing, error: listError } = await adminClient.auth.admin.listUsers()
  if (listError) {
    return NextResponse.json(
      { error: 'Failed to list users', details: listError.message },
      { status: 500 }
    )
  }

  const alreadyExists = existing.users.find((u) => u.email === seedEmail)
  if (alreadyExists) {
    return NextResponse.json({
      ok: true,
      message: `Admin user ${seedEmail} already exists. Sign in with their password or send a magic link from /login.`,
      userId: alreadyExists.id,
    })
  }

  // Create the admin user with a magic-link invite email
  const { data, error } = await adminClient.auth.admin.createUser({
    email: seedEmail,
    email_confirm: true,
    user_metadata: { role: 'admin' },
  })

  if (error) {
    return NextResponse.json(
      { error: 'Failed to create admin user', details: error.message },
      { status: 500 }
    )
  }

  // Also send a magic-link invite so they can log in immediately
  await adminClient.auth.signInWithOtp({
    email: seedEmail,
    options: { emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'}/admin` },
  }).catch(() => {
    // Non-fatal — user can still request a magic link from /login
  })

  return NextResponse.json({
    ok: true,
    message: `Admin user ${seedEmail} created. A magic-link invite email was sent. Check the inbox + Spam folder.`,
    userId: data.user.id,
  }, { status: 201 })
}
