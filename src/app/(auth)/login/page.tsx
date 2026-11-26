import { Suspense } from 'react'
import { LoginForm } from '@/components/admin/login-form'

/**
 * AUTH AREA (`/login`) — staff/admin sign-in.
 * Password or magic-link login, powered by Supabase Auth when configured.
 */
export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="size-8 rounded-md bg-muted animate-pulse" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  )
}
