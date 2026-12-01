import { AdminLoginCard } from '@/components/admin/admin-login-card'

/**
 * AUTH AREA (`/login`) — staff/admin sign-in.
 * Compatibility URL for the server-side Prisma credential login.
 */
export default function LoginPage() {
  // Keep /login as a compatibility URL, but render the same server-side
  // Prisma credential form used by the admin area. Redirecting to /admin here
  // would loop because unauthenticated /admin requests point back to /login.
  return <AdminLoginCard />
}
