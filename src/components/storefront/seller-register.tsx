'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Store, User, Mail, Lock, Phone, MapPin, Tag, Palette, Loader2, Sparkles, ArrowRight, CheckCircle2, ShieldCheck, Package } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useRegister, useCities } from '@/lib/queries'

const SHOP_COLORS = ['#f59e0b', '#dc2626', '#16a34a', '#0891b2', '#7c3aed', '#db2777', '#ea580c', '#0d9488']

export function SellerRegister() {
  const router = useRouter()
  const register = useRegister()
  const { data: cities, isLoading: citiesLoading } = useCities(true)

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    shopName: '',
    shopDescription: '',
    shopTagline: '',
    shopColor: '#f59e0b',
    cityId: '',
  })

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }))

  // Derive the city to show/submit: the seller's explicit pick, else the first
  // active city (so the picker is never empty). This avoids a setState-in-effect.
  const selectedCityId = form.cityId || (cities && cities.length ? cities[0].id : '')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name || !form.email || !form.password || !form.shopName || !form.shopDescription) {
      toast.error('Please fill in all required fields')
      return
    }
    register.mutate({ ...form, cityId: selectedCityId }, {
      onSuccess: (data: any) => {
        if (data?.user?.role === 'super_admin') {
          toast.success('Welcome, platform owner!', {
            description: 'Your super admin account is ready. Redirecting to the admin panel…',
          })
          setTimeout(() => router.push('/admin'), 900)
        } else {
          // Seller registered → pending approval. Redirect to /admin where they
          // see the PendingApprovalScreen explaining the workflow + WhatsApp link.
          toast.success('Application received!', {
            description: 'Your seller account is pending approval. The platform owner will contact you on WhatsApp shortly.',
          })
          setTimeout(() => router.push('/admin'), 1200)
        }
      },
      onError: (err: any) => toast.error('Registration failed', { description: err.message }),
    })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-background to-orange-50">
      {/* Top bar */}
      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <a href="/" className="flex items-center gap-2 font-bold">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Store className="size-5" />
            </div>
            Marketplace
          </a>
          <a href="/admin" className="text-sm text-muted-foreground hover:text-foreground">
            Already a seller? <span className="font-medium text-foreground">Sign in</span>
          </a>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[1.1fr_0.9fr] lg:py-12">
        {/* Form */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Card className="overflow-hidden border-0 shadow-xl shadow-amber-900/5">
            <div className="bg-gradient-to-r from-primary to-orange-600 px-6 py-5 text-white">
              <div className="flex items-center gap-2 text-sm font-medium text-white/90">
                <Sparkles className="size-4" /> Open your store in minutes
              </div>
              <h1 className="mt-1 text-2xl font-bold tracking-tight">Become a seller</h1>
              <p className="mt-1 text-sm text-white/80">
                Create your account and your shop at the same time. Start listing products right away.
              </p>
            </div>
            <CardContent className="p-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Account section */}
                <fieldset className="space-y-4">
                  <legend className="flex items-center gap-2 text-sm font-semibold">
                    <User className="size-4 text-primary" /> Your account
                  </legend>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Full name" icon={<User className="size-4" />}>
                      <Input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Asif Khan" required />
                    </Field>
                    <Field label="Phone (optional)" icon={<Phone className="size-4" />}>
                      <Input value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="03XX-XXXXXXX" />
                    </Field>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Email" icon={<Mail className="size-4" />}>
                      <Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="you@email.com" required />
                    </Field>
                    <Field label="Password" icon={<Lock className="size-4" />}>
                      <Input type="password" value={form.password} onChange={(e) => set('password', e.target.value)} placeholder="At least 6 characters" required />
                    </Field>
                  </div>
                </fieldset>

                {/* Shop section */}
                <fieldset className="space-y-4">
                  <legend className="flex items-center gap-2 text-sm font-semibold">
                    <Store className="size-4 text-primary" /> Your store
                  </legend>
                  <Field label="Shop name" icon={<Tag className="size-4" />}>
                    <Input value={form.shopName} onChange={(e) => set('shopName', e.target.value)} placeholder="Asif's Honey & Dry Fruits" required />
                  </Field>
                  <Field label="Shop tagline (optional)" icon={<Tag className="size-4" />}>
                    <Input value={form.shopTagline} onChange={(e) => set('shopTagline', e.target.value)} placeholder="Pure, natural, sourced from Charsadda" />
                  </Field>
                  <Field label="Shop description" >
                    <Textarea
                      value={form.shopDescription}
                      onChange={(e) => set('shopDescription', e.target.value)}
                      placeholder="Tell shoppers what you sell and what makes your store special…"
                      rows={3}
                      required
                    />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Your city" icon={<MapPin className="size-4" />}>
                      <Select value={selectedCityId} onValueChange={(v) => set('cityId', v)} disabled={citiesLoading}>
                        <SelectTrigger><SelectValue placeholder="Select your city" /></SelectTrigger>
                        <SelectContent className="max-h-72">
                          {(cities ?? []).map((c) => (
                            <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field label="Shop accent color" icon={<Palette className="size-4" />}>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {SHOP_COLORS.map((c) => (
                          <button
                            type="button"
                            key={c}
                            onClick={() => set('shopColor', c)}
                            aria-label={`Color ${c}`}
                            className="size-7 rounded-full ring-offset-2 ring-offset-background transition hover:scale-110"
                            style={{ backgroundColor: c, boxShadow: form.shopColor === c ? `0 0 0 2px ${c}` : 'none' }}
                          />
                        ))}
                      </div>
                    </Field>
                  </div>
                </fieldset>

                <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted-foreground">
                    By registering you agree to the marketplace seller terms. The first registered account becomes the platform super admin.
                  </p>
                  <Button type="submit" disabled={register.isPending} className="shrink-0 sm:w-auto">
                    {register.isPending ? <Loader2 className="size-4 animate-spin" /> : <Store className="size-4" />}
                    Create my store
                    <ArrowRight className="size-4" />
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </motion.div>

        {/* Benefits panel */}
        <motion.aside
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.08 }}
          className="flex flex-col gap-4 lg:pt-14"
        >
          <div>
            <div className="mb-1 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-primary">
              <ShieldCheck className="size-3.5" /> Why sell here
            </div>
            <h2 className="text-3xl font-bold leading-tight tracking-tight">
              Your own store, your own rules.
            </h2>
            <p className="mt-2 text-muted-foreground">
              Join a growing marketplace of Pakistani sellers. Manage products, track orders, and grow your brand — all from one dashboard.
            </p>
          </div>
          <ul className="space-y-3">
            {[
              { icon: Store, title: 'Dedicated storefront', body: 'Your shop gets its own page, logo, banner and accent color — fully customizable.' },
              { icon: ShieldCheck, title: 'Scoped admin access', body: 'You see only your products and orders. The platform owner manages everything else.' },
              { icon: MapPin, title: 'Reach nearby buyers', body: 'Your city powers "near you" recommendations so local shoppers find you first.' },
              { icon: Sparkles, title: 'Smart recommendations', body: 'Your products appear in trending, "for you" and related feeds automatically.' },
            ].map((b) => (
              <li key={b.title} className="flex items-start gap-3 rounded-xl border bg-card p-4">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <b.icon className="size-5" />
                </div>
                <div>
                  <div className="font-medium">{b.title}</div>
                  <div className="text-sm text-muted-foreground">{b.body}</div>
                </div>
              </li>
            ))}
          </ul>
          <div className="mt-auto flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">
            <CheckCircle2 className="size-4 shrink-0" />
            No setup fees · No listing fees · Start selling today
          </div>
        </motion.aside>
      </div>

      {/* How it works — 4 simple steps */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="mt-12"
      >
        <h2 className="text-center text-2xl font-bold tracking-tight mb-2">How it works</h2>
        <p className="text-center text-sm text-muted-foreground mb-8">From registration to your first sale in 4 simple steps.</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { step: 1, icon: User, title: 'Register your shop', desc: 'Fill the form above with your name, phone, and shop details. Takes 2 minutes.' },
            { step: 2, icon: ShieldCheck, title: 'Get approved', desc: 'The platform owner reviews your application and contacts you on WhatsApp.' },
            { step: 3, icon: Package, title: 'List your products', desc: 'Upload photos, set prices, manage stock — all from your seller dashboard.' },
            { step: 4, icon: Store, title: 'Start selling', desc: 'Your shop goes live on the marketplace. Receive orders, ship, and get paid.' },
          ].map((s, i) => {
            const Icon = s.icon
            return (
              <motion.div
                key={s.step}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="relative rounded-xl border bg-card p-5"
              >
                <div className="absolute -top-3 -left-3 flex size-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-bold shadow-sm">
                  {s.step}
                </div>
                <div className="mb-3 mt-2">
                  <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-5" />
                  </div>
                </div>
                <div className="font-medium">{s.title}</div>
                <div className="text-sm text-muted-foreground mt-1">{s.desc}</div>
              </motion.div>
            )
          })}
        </div>
      </motion.div>
    </div>
  )
}

function Field({
  label,
  icon,
  children,
}: {
  label: string
  icon?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label className="flex items-center gap-1.5 text-xs">
        {icon && <span className="text-muted-foreground">{icon}</span>}
        {label}
      </Label>
      {children}
    </div>
  )
}
