'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { User, Phone, Mail, Loader2, Package, Store } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCustomer } from '@/lib/customer-store'

/**
 * Customer sign-in page — phone-first.
 *
 * Customers sign in with phone + name (no password — lightweight, like Daraz).
 * Email is optional (some customers don't have email). We persist a local
 * profile so they can see their order history (looked up by phone OR email)
 * and check out faster (auto-filled contact + address).
 *
 * Signed-in customers land on /account where their orders load automatically.
 */
export default function CustomerLoginPage() {
  const router = useRouter()
  const profile = useCustomer((s) => s.profile)
  const signIn = useCustomer((s) => s.signIn)

  const [phone, setPhone] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)

  // If already signed in, redirect to /account.
  useEffect(() => {
    if (profile?.phone) {
      router.replace('/account')
    }
  }, [profile, router])

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault()
    if (!phone.trim() || phone.trim().length < 7) {
      toast.error('Please enter a valid phone number')
      return
    }
    if (!name.trim()) {
      toast.error('Please enter your name')
      return
    }
    setLoading(true)
    // Lightweight: persist the profile locally. (In live mode with Supabase,
    // this would be a phone-OTP sign-in; here we trust the phone as identity.)
    setTimeout(() => {
      signIn({
        phone: phone.trim(),
        name: name.trim(),
        email: email.trim() || '',
      })
      toast.success(`Welcome, ${name.trim().split(' ')[0]}!`)
      router.push('/account')
      setLoading(false)
    }, 400)
  }

  // If the profile got set (signed in), show a brief loader while redirect happens.
  if (profile?.phone) {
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
            <h1 className="text-2xl font-bold tracking-tight">Marketplace</h1>
            <p className="text-sm text-muted-foreground">Customer Account</p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Sign in / Create account</CardTitle>
            <CardDescription>
              Enter your phone number + name — that&apos;s it. No password needed.
              We&apos;ll look up your orders by phone so you can track them in one tap.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSignIn} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="c-phone">Phone number *</Label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="c-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="03XX-XXXXXXX"
                    className="pl-9"
                    required
                    autoComplete="tel"
                    inputMode="tel"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  We use your phone to find your past orders. No password — your phone is your account.
                </p>
              </div>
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
                <Label htmlFor="c-email">Email (optional)</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="c-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="pl-9"
                    autoComplete="email"
                  />
                </div>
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
          <a href="/" className="hover:text-foreground hover:underline">Continue shopping</a>
          {' — '}
          <a href="/track" className="hover:text-foreground hover:underline">Track an order</a>
        </p>
      </div>
    </div>
  )
}
