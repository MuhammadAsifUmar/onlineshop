'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { MessageCircle, Mail, Phone, MapPin, Store, Send, Loader2, CheckCircle2, MessageSquare, ArrowRight } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { useSendContact, useCities, useSettings } from '@/lib/queries'
import { toWhatsAppUrl } from '@/lib/settings'

/**
 * ContactSellerForm — a public "Apply to sell" / general contact form.
 * The message lands in the super admin's Contact Inbox, and the form also
 * offers a direct WhatsApp deep link to the platform owner's number (set in
 * Settings → adminWhatsapp) so the applicant can negotiate directly.
 */
export function ContactSellerForm() {
  const send = useSendContact()
  const { data: cities } = useCities(true)
  const { data: settings } = useSettings()
  const adminWhatsapp = settings?.adminWhatsapp || settings?.whatsappNumber || settings?.socialWhatsapp || ''
  const adminEmail = settings?.footerEmail || ''
  const adminPhone = settings?.footerPhone || settings?.footerPhone2 || ''

  const [form, setForm] = useState({
    name: '', email: '', phone: '', whatsapp: '', shopName: '', cityId: '', message: '', intent: 'sell',
  })
  const [submitted, setSubmitted] = useState(false)

  // Build the WhatsApp deep link inline from the current form state — no effect,
  // no setState-in-effect lint warning. Updates instantly as the form changes.
  const whatsappLink = toWhatsAppUrl(adminWhatsapp)
  const whatsappMessageLink = whatsappLink
    ? `${whatsappLink}?text=${encodeURIComponent(
        `Hi, I'm ${form.name || '...'} (${form.email || '...'}). I'd like to apply to sell on the marketplace.` +
        (form.shopName ? ` Shop: ${form.shopName}.` : '') +
        (form.message ? ` Message: ${form.message}` : '')
      )}`
    : ''

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name || !form.email || !form.phone || !form.message) {
      toast.error('Please fill in name, email, phone and message')
      return
    }
    send.mutate(form, {
      onSuccess: () => {
        setSubmitted(true)
        toast.success('Message sent!', {
          description: adminWhatsapp
            ? 'The platform owner will reply on WhatsApp shortly.'
            : 'The platform owner will reply by email shortly.',
        })
      },
      onError: (err: any) => toast.error('Failed to send', { description: err.message }),
    })
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 via-background to-orange-50 flex items-center justify-center p-4">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
          <Card className="border-0 shadow-xl">
            <div className="bg-emerald-600 px-6 py-8 text-white text-center rounded-t-xl">
              <CheckCircle2 className="size-12 mx-auto" />
              <h1 className="mt-3 text-2xl font-bold">Message received</h1>
              <p className="mt-1 text-sm text-white/90">Thank you, {form.name.split(' ')[0]}! The platform owner has been notified.</p>
            </div>
            <CardContent className="p-6 space-y-4">
              <p className="text-sm text-muted-foreground">
                Your message is in the admin inbox. To speed things up, message the platform owner directly on WhatsApp — they can negotiate with you in real time.
              </p>
              {whatsappMessageLink && (
                <Button asChild className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
                  <a href={whatsappMessageLink} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="size-4" /> Chat with the owner on WhatsApp <ArrowRight className="size-4" />
                  </a>
                </Button>
              )}
              {adminEmail && (
                <Button asChild variant="outline" className="w-full">
                  <a href={`mailto:${adminEmail}`}><Mail className="size-4" /> Or email: {adminEmail}</a>
                </Button>
              )}
              {adminPhone && (
                <Button asChild variant="outline" className="w-full">
                  <a href={`tel:${adminPhone.replace(/[^+\d]/g, '')}`}><Phone className="size-4" /> Call: {adminPhone}</a>
                </Button>
              )}
              <Button asChild variant="ghost" className="w-full">
                <a href="/">Back to store</a>
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-background to-orange-50">
      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <a href="/" className="flex items-center gap-2 font-bold">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Store className="size-5" /></div>
            Marketplace
          </a>
          <a href="/sell" className="text-sm text-muted-foreground hover:text-foreground">Ready to register? <span className="font-medium text-foreground">Apply</span></a>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[1.1fr_0.9fr] lg:py-12">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-0 shadow-xl">
            <div className="bg-gradient-to-r from-primary to-orange-600 px-6 py-5 text-white">
              <div className="flex items-center gap-2 text-sm font-medium text-white/90"><MessageSquare className="size-4" /> Contact the platform owner</div>
              <h1 className="mt-1 text-2xl font-bold tracking-tight">Apply to sell, or send a message</h1>
              <p className="mt-1 text-sm text-white/80">Tell us about your shop. We'll review your application and get back to you on WhatsApp.</p>
            </div>
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Your name" icon={<MessageCircle className="size-4" />}>
                    <Input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Asif Khan" required />
                  </Field>
                  <Field label="Phone" icon={<Phone className="size-4" />}>
                    <Input value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="03XX-XXXXXXX" required />
                  </Field>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Email" icon={<Mail className="size-4" />}>
                    <Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="you@email.com" required />
                  </Field>
                  <Field label="WhatsApp (optional)" icon={<MessageCircle className="size-4" />}>
                    <Input value={form.whatsapp} onChange={(e) => set('whatsapp', e.target.value)} placeholder="03XX-XXXXXXX" />
                  </Field>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Shop name (optional)" icon={<Store className="size-4" />}>
                    <Input value={form.shopName} onChange={(e) => set('shopName', e.target.value)} placeholder="Asif's Honey & Dry Fruits" />
                  </Field>
                  <Field label="Your city" icon={<MapPin className="size-4" />}>
                    <Select value={form.cityId} onValueChange={(v) => set('cityId', v)}>
                      <SelectTrigger><SelectValue placeholder="Select your city" /></SelectTrigger>
                      <SelectContent className="max-h-72">
                        {(cities ?? []).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </Field>
                </div>
                <div className="space-y-1.5">
                  <Label>Your message</Label>
                  <Textarea value={form.message} onChange={(e) => set('message', e.target.value)} placeholder="Tell us about your shop, what you sell, and any questions you have about selling on the marketplace…" rows={4} required />
                </div>
                <Button type="submit" disabled={send.isPending} className="w-full sm:w-auto">
                  {send.isPending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                  Send message
                </Button>
              </form>
            </CardContent>
          </Card>
        </motion.div>

        <motion.aside initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="flex flex-col gap-4 lg:pt-14">
          <div>
            <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary"><MessageCircle className="size-3.5" /> Talk to us directly</div>
            <h2 className="text-3xl font-bold leading-tight tracking-tight">Prefer to chat first?</h2>
            <p className="mt-2 text-muted-foreground">If you'd rather negotiate before filling the form, reach the platform owner directly:</p>
          </div>
          {whatsappMessageLink && (
            <Button asChild size="lg" className="bg-emerald-600 hover:bg-emerald-700 text-white">
              <a href={whatsappMessageLink} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-5" /> WhatsApp the owner</a>
            </Button>
          )}
          {adminEmail && (
            <Button asChild size="lg" variant="outline">
              <a href={`mailto:${adminEmail}`}><Mail className="size-5" /> {adminEmail}</a>
            </Button>
          )}
          {adminPhone && (
            <Button asChild size="lg" variant="outline">
              <a href={`tel:${adminPhone.replace(/[^+\d]/g, '')}`}><Phone className="size-5" /> Call {adminPhone}</a>
            </Button>
          )}
          {!adminWhatsapp && !adminEmail && !adminPhone && (
            <div className="rounded-xl border bg-amber-50 p-4 text-sm text-amber-800">
              The platform owner hasn't published their contact details yet — use the form above and they'll reply.
            </div>
          )}
          <ul className="mt-4 space-y-3 text-sm">
            <li className="flex items-start gap-3"><CheckCircle2 className="size-5 text-emerald-600 shrink-0" /><div><div className="font-medium">Fast review</div><div className="text-muted-foreground">Applications are usually reviewed within 24 hours.</div></div></li>
            <li className="flex items-start gap-3"><CheckCircle2 className="size-5 text-emerald-600 shrink-0" /><div><div className="font-medium">Negotiate commission</div><div className="text-muted-foreground">Discuss commission rates, featured placement, and more.</div></div></li>
            <li className="flex items-start gap-3"><CheckCircle2 className="size-5 text-emerald-600 shrink-0" /><div><div className="font-medium">Real-time answers</div><div className="text-muted-foreground">WhatsApp is the fastest way to reach us.</div></div></li>
          </ul>
        </motion.aside>
      </div>
    </div>
  )
}

function Field({ label, icon, children }: { label: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="flex items-center gap-1.5 text-xs">
        {icon && <span className="text-muted-foreground">{icon}</span>}{label}
      </Label>
      {children}
    </div>
  )
}
