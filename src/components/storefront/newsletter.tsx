'use client'

import { useState } from 'react'
import { Mail, Send, Loader2, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { toast } from 'sonner'
import { useSettings } from '@/lib/queries'
import { Reveal } from '@/components/shared/reveal'

/**
 * Newsletter — email capture (Shopify/Daraz-style). Submissions go to
 * /api/newsletter (Subscriber model, admin-visible). Success state replaces
 * the form so the user gets instant feedback.
 */
export function Newsletter() {
  const { data: settings } = useSettings()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      toast.error('Please enter a valid email address')
      return
    }
    setLoading(true)
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed, source: 'home' }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to subscribe')
      setDone(true)
      toast.success(data.message || 'Subscribed!')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Something went wrong'
      toast.error('Could not subscribe', { description: message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Reveal as="section" y={28}>
      <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/10 via-card to-primary/5 p-6 shadow-sm sm:p-10">
        {/* Decorative circles */}
        <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-primary/10 blur-2xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-20 -left-10 size-40 rounded-full bg-primary/10 blur-2xl" aria-hidden />

        <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-md">
            <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
              <Mail className="size-3.5" />
              Newsletter
            </div>
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
              Get deals before everyone else
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Flash deals, restocks and seasonal harvests from{' '}
              {settings?.storeName || 'our store'} — straight to your inbox. No spam, unsubscribe
              anytime.
            </p>
          </div>

          {done ? (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
              <CheckCircle2 className="size-5 shrink-0" />
              You&apos;re on the list — welcome!
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="flex w-full max-w-md gap-2"
              aria-label="Subscribe to the newsletter"
            >
              <label htmlFor="newsletter-email" className="sr-only">
                Email address
              </label>
              <Input
                id="newsletter-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 bg-background"
                disabled={loading}
              />
              <Button type="submit" size="lg" disabled={loading || !email.trim()} className="h-11 shrink-0">
                {loading ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                <span className="hidden sm:inline">{loading ? 'Joining…' : 'Subscribe'}</span>
              </Button>
            </form>
          )}
        </div>
      </div>
    </Reveal>
  )
}
