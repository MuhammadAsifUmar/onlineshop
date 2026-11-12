'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { User, Mail, Loader2, Package, Store } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCustomer } from '@/lib/customer-store'

/**
 * Customer sign-in page.
 *
 * In demo mode (no Supabase): the customer enters their email + name, which creates
 * a local profile. They can then see their order history (looked up by email) and
 * checkout faster (auto-filled info).
 *
 * In live mode (Supabase configured): this would wire up to real Supabase Auth.
 * For now, both modes behave the same UX-wise.
 */
export default function CustomerLoginPage() {
  const router = useRouter()
  const profile = useCustomer((s) => s.profile)
  const signIn = useCustomer((s) => s.signIn)

  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)

  // If already signed in, redirect to /account (navigating in an effect is fine).
  useEffect(() => {
    if (profile?.email) {
      router.replace('/account')
    }
  }, [profile, router])

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.error('Please enter a valid email')
      return
    }
    if (!name.trim()) {
      toast.error('Please enter your name')
      return
    }
    setLoading(true)
    // Simulate a brief sign-in (in live mode, this would be Supabase signInWithOtp or signInWithPassword)
    setTimeout(() => {
      signIn({ email: email.trim(), name: name.trim() })
      toast.success(`Welcome, ${name.trim().split(' ')[0]}!`)
      router.push('/account')
      setLoading(false)
    }, 400)
  }

  // If the profile got set (signed in), show a brief loader while the redirect happens.
  if (profile?.email) {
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
            <p className="text-sm text-muted-foreground">Customer Account</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Sign in to your account</CardTitle>
            <CardDescription>
              Sign in to see your order history and check out faster. New customer? Just enter your
              email + name — we&apos;ll create your account instantly.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSignIn} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="c-name">Your name *</Label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="c-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Imran Khan"
                    className="pl-9"
                    required
                    autoComplete="name"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="c-email">Email *</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="c-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="pl-9"
                    required
                    autoComplete="email"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  We&apos;ll use this email to look up your past orders and save your info for faster checkout.
                </p>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? <Loader2 className="size-4 animate-spin" /> : <Package className="size-4" />}
                {loading ? 'Signing in…' : 'Sign in / Create account'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Prefer to shop as a guest?{' '}
          <a href="/" className="hover:text-foreground hover:underline">
            Continue shopping
          </a>{' '}
          — you can check out without an account.
        </p>
      </div>
    </div>
  )
}
