import { Suspense } from 'react'
import { LoginForm } from '@/components/admin/login-form'

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="size-8 rounded-md bg-muted animate-pulse" />
      </div>
    }>
      <LoginForm />
    </Suspense>
  )
}
