import { redirect } from 'next/navigation'

/**
 * AUTH AREA (`/login`) — staff/admin sign-in.
 * Password or magic-link login, powered by Supabase Auth when configured.
 */
export default function LoginPage() {
  // The marketplace uses the server-side Prisma credential flow in /admin.
  // Keep /login as a compatibility URL and avoid the obsolete browser-side
  // Supabase password form, which could receive a misconfigured secret key.
  redirect('/admin')
}
