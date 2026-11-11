'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Store, Loader2, Mail, Lock, LogIn, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { isSupabaseConfiguredSafe } from '@/lib/supabase-helpers'

export function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [magicMode, setMagicMode] = useState(false)
  const [configured, setConfigured] = useState<boolean | null>(null)

  useEffect(() => {
    setConfigured(isSupabaseConfiguredSafe())
  }, [])

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !password.trim()) {
      toast.error('Email and password are required')
      return
    }
    setLoading(true)
    try {
      const { createBrowserClient } = await import('@/lib/supabase-browser')
      const supabase = createBrowserClient()
      if (!supabase) {
        toast.error('Supabase not configured', {
          description: 'Add your credentials to .env to enable login.',
        })
        setLoading(false)
        return
      }
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) {
        toast.error('Login failed', { description: error.message })
        setLoading(false)
        return
      }
      toast.success('Welcome back!')
      router.push('/?view=admin')
      router.refresh()
    } catch (err: any) {
      toast.error('Login failed', { description: err.message })
      setLoading(false)
    }
  }

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) {
      toast.error('Email is required')
      return
    }
    setLoading(true)
    try {
      const { createBrowserClient } = await import('@/lib/supabase-browser')
      const supabase = createBrowserClient()
      if (!supabase) {
        toast.error('Supabase not configured')
        setLoading(false)
        return
      }
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${window.location.origin}/?view=admin` },
      })
      if (error) {
        toast.error('Failed to send magic link', { description: error.message })
        setLoading(false)
        return
      }
      toast.success('Magic link sent!', {
        description: 'Check your email for a login link. It expires in 10 minutes.',
      })
      setLoading(false)
    } catch (err: any) {
      toast.error('Failed', { description: err.message })
      setLoading(false)
    }
  }

  // While checking config, show nothing (prevents layout shift)
  if (configured === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/10 via-background to-background p-4">
      <div className="w-full max-w-md space-y-4">
        {/* Brand */}
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="size-14 rounded-xl bg-primary text-primary-foreground flex items-center justify-center shadow-lg">
            <Store className="size-7" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Asif&apos;s Brothers Store</h1>
            <p className="text-sm text-muted-foreground">Admin Portal</p>
          </div>
        </div>

        {/* Demo mode notice */}
        {!configured && (
          <Card className="border-amber-300 bg-amber-50">
            <CardContent className="p-4 flex items-start gap-3">
              <Sparkles className="size-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-sm">
                <div className="font-medium text-amber-900">Demo mode — no auth configured</div>
                <p className="text-amber-800 mt-0.5">
                  Supabase credentials aren&apos;t set yet. Until then, admin is open (no login
                  required). Add credentials to <code className="bg-amber-100 px-1 rounded">.env</code>{' '}
                  to enable secure login.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => router.push('/?view=admin')}
                >
                  Continue to admin (demo) →
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <Card className={configured ? '' : 'opacity-60'}>
          <CardHeader>
            <CardTitle className="text-lg">Sign in</CardTitle>
            <CardDescription>
              {magicMode
                ? 'Enter your email — we&apos;ll send a one-time login link.'
                : 'Enter your admin email and password.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {magicMode ? (
              <form onSubmit={handleMagicLink} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="magic-email">Email</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="magic-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@asifbrothers.com"
                      className="pl-9"
                      required
                      disabled={!configured}
                      autoComplete="email"
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={loading || !configured}>
                  {loading ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
                  Send magic link
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => setMagicMode(false)}
                >
                  ← Use password instead
                </Button>
              </form>
            ) : (
              <form onSubmit={handlePasswordLogin} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="email">Email</Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@asifbrothers.com"
                      className="pl-9"
                      required
                      disabled={!configured}
                      autoComplete="email"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="pl-9"
                      required
                      disabled={!configured}
                      autoComplete="current-password"
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={loading || !configured}>
                  {loading ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />}
                  Sign in
                </Button>
                <Separator />
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => setMagicMode(true)}
                  disabled={!configured}
                >
                  ✨ Send me a magic link instead
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Secure administrative access only ·{' '}
          <a href="/" className="hover:text-foreground hover:underline">
            Back to store
          </a>
        </p>
      </div>
    </div>
  )
}
