'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Store, Mail, Lock, LogIn, Loader2, Sparkles, ArrowRight } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useLogin } from '@/lib/queries'

/**
 * AdminLoginCard — credential login for marketplace users (super admin + sellers).
 * Used by the locked admin screen. The session is set via an httpOnly cookie
 * on success, then the page reloads so the admin resolves the new session.
 */
export function AdminLoginCard({ needsBootstrap = false }: { needsBootstrap?: boolean }) {
  const router = useRouter()
  const login = useLogin()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password.trim()) {
      toast.error('Email and password are required')
      return
    }
    login.mutate(
      { email, password },
      {
        onSuccess: () => {
          toast.success('Welcome back!')
          // Reload so the admin re-evaluates the session cookie server-side.
          window.location.reload()
        },
        onError: (err: any) => toast.error('Login failed', { description: err.message }),
      }
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-amber-50 via-background to-orange-50 p-4">
      <div className="w-full max-w-md space-y-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="size-14 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-lg">
            <Store className="size-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Marketplace</h1>
            <p className="text-sm text-muted-foreground">Seller & Admin Portal</p>
          </div>
        </div>

        {needsBootstrap && (
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="p-4 flex items-start gap-3">
              <Sparkles className="size-5 text-primary shrink-0 mt-0.5" />
              <div className="text-sm">
                <div className="font-medium">Welcome — set up your marketplace</div>
                <p className="text-muted-foreground mt-0.5">
                  No sellers yet. The first person to register becomes the platform super admin.
                </p>
                <Button asChild type="button" size="sm" className="mt-3">
                  <a href="/sell">
                    Register as super admin
                    <ArrowRight className="size-4" />
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Sign in</CardTitle>
            <CardDescription>
              Enter your seller or admin email and password.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="admin-email">Email</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="admin-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@email.com"
                    className="pl-9"
                    required
                    autoComplete="email"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="admin-password">Password</Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="admin-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="pl-9"
                    required
                    autoComplete="current-password"
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={login.isPending}>
                {login.isPending ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />}
                Sign in
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Want to sell? <a href="/sell" className="font-medium text-foreground hover:underline">Open a store</a>
          {' · '}
          <a href="/" className="hover:text-foreground hover:underline">Back to store</a>
        </p>
      </div>
    </div>
  )
}
