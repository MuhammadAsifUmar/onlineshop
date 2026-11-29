'use client'

import { motion } from 'framer-motion'
import { Clock, XCircle, Ban, MessageCircle, ArrowRight, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useSettings, useLogout } from '@/lib/queries'
import type { AuthUser } from '@/lib/types'

/**
 * PendingApprovalScreen — shown when a signed-in seller is not yet approved.
 *   pending  → "we're reviewing your application" + WhatsApp link to super admin.
 *   rejected → "your application was rejected" + reason + contact link.
 *   suspended→ "your account has been suspended" + contact link.
 */
export function PendingApprovalScreen({ user }: { user: AuthUser }) {
  const { data: settings } = useSettings()
  const logout = useLogout()
  // Super admin's WhatsApp — read from the site settings (admin-configurable).
  // Falls back to a placeholder so the button always works in demo.
  const adminWhatsapp = settings?.adminWhatsapp || settings?.whatsappNumber || ''
  const adminEmail = settings?.footerEmail || ''

  const status = user.status
  const Icon = status === 'pending' ? Clock : status === 'rejected' ? XCircle : Ban
  const title =
    status === 'pending' ? 'Application under review'
    : status === 'rejected' ? 'Application rejected'
    : 'Account suspended'
  const body =
    status === 'pending'
      ? "Thanks for registering! The platform owner is reviewing your seller application. You'll be notified via WhatsApp/email once it's approved — usually within 24 hours. Until then, you can't access the seller dashboard."
    : status === 'rejected'
      ? `Your seller application was not approved.${user && (user as any).rejectionReason ? ` Reason: ${(user as any).rejectionReason}` : ''} Contact the platform owner if you'd like to discuss this.`
    : 'Your seller account has been suspended by the platform owner. Please contact them to resolve this.'

  const handleLogout = async () => {
    await logout.mutateAsync()
    window.location.href = '/'
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-amber-50 via-background to-orange-50 p-4">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md"
      >
        <Card className="overflow-hidden border-0 shadow-xl">
          <div className={`px-6 py-5 text-white ${status === 'pending' ? 'bg-amber-500' : status === 'rejected' ? 'bg-rose-600' : 'bg-zinc-700'}`}>
            <Icon className="size-7" />
            <h1 className="mt-2 text-2xl font-bold">{title}</h1>
          </div>
          <CardContent className="p-6 space-y-4">
            <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>

            <div className="rounded-xl border bg-muted/40 p-4 text-sm">
              <div className="font-medium">{user.name}</div>
              <div className="text-muted-foreground">{user.email}</div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Contact the platform owner</div>
              {adminWhatsapp && (
                <Button asChild className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
                  <a href={`https://wa.me/${adminWhatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">
                    <MessageCircle className="size-4" /> Chat on WhatsApp <ArrowRight className="size-4" />
                  </a>
                </Button>
              )}
              {adminEmail && (
                <Button asChild variant="outline" className="w-full">
                  <a href={`mailto:${adminEmail}`}>Email: {adminEmail}</a>
                </Button>
              )}
              {!adminWhatsapp && !adminEmail && (
                <p className="text-xs text-muted-foreground text-center">
                  The platform owner hasn't published their contact details yet. Please check back shortly.
                </p>
              )}
            </div>

            <Button variant="ghost" className="w-full" onClick={handleLogout}>
              <LogOut className="size-4" /> Sign out
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  )
}
