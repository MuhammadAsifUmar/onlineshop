'use client'

import { useState } from 'react'
import { MessageCircle, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSettings } from '@/lib/queries'
import { toWhatsAppUrl } from '@/lib/settings'

/**
 * Floating WhatsApp button — appears on every storefront page.
 * Uses settings.socialWhatsapp for the link (admin-managed).
 * Shows a small greeting card on first interaction, then collapses to a button.
 * Hidden on admin pages (detected via the /admin path or legacy ?view=admin).
 *
 * Initial state is derived synchronously from window/sessionStorage so there's
 * no flash + no setState-in-effect lint issue.
 */
function getInitialIsAdmin(): boolean {
  if (typeof window === 'undefined') return false
  return (
    window.location.pathname.startsWith('/admin') ||
    new URLSearchParams(window.location.search).get('view') === 'admin'
  )
}
function getInitialDismissed(): boolean {
  if (typeof window === 'undefined') return false
  return !!sessionStorage.getItem('whatsapp-greeted')
}

export function FloatingWhatsApp() {
  const { data: settings } = useSettings()
  // Admin sets the number in Settings → WhatsApp & contact. Accepts raw numbers or full URLs.
  const whatsapp = toWhatsAppUrl(settings?.socialWhatsapp)
  const [open, setOpen] = useState(false)
  // Lazy initializers run only once, synchronously, on first render — no effect.
  const [dismissed, setDismissed] = useState(getInitialDismissed)
  const [isAdmin] = useState(getInitialIsAdmin)

  if (isAdmin || !whatsapp) return null

  const message = `Assalamualaikum! I have a question about your products.`
  const url = `${whatsapp}?text=${encodeURIComponent(message)}`

  const handleOpen = () => {
    setOpen((o) => !o)
    if (!dismissed) {
      sessionStorage.setItem('whatsapp-greeted', '1')
      setDismissed(true)
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2 print:hidden">
      {open && !dismissed && (
        <div className="relative max-w-[260px] rounded-lg border bg-card shadow-lg p-3 pr-7 animate-in fade-in slide-in-from-bottom-2">
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="absolute top-1 right-1 size-6 rounded-full text-muted-foreground hover:bg-muted flex items-center justify-center"
            aria-label="Dismiss"
          >
            <X className="size-3.5" />
          </button>
          <div className="flex items-start gap-2.5">
            <div className="size-9 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <MessageCircle className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium">{settings?.storeName || process.env.NEXT_PUBLIC_STORE_NAME || "Marketplace"}</div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Hi! 👋 Need help choosing, or want to confirm an order? Message us — we usually reply within minutes.
              </p>
            </div>
          </div>
          <Button asChild size="sm" className="mt-3 w-full bg-emerald-600 hover:bg-emerald-700 text-white">
            <a href={url} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="size-3.5" />
              Chat on WhatsApp
            </a>
          </Button>
        </div>
      )}

      {/* Floating button */}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with us on WhatsApp"
        className="group relative size-14 rounded-full bg-emerald-500 text-white shadow-lg hover:bg-emerald-600 flex items-center justify-center transition-all hover:scale-105"
        onMouseEnter={() => setOpen(true)}
        onClick={(e) => {
          // Don't toggle when the greeting is already dismissed
          if (dismissed) return
          e.preventDefault()
          handleOpen()
        }}
      >
        <MessageCircle className="size-7" />
        {!dismissed && (
          <span className="absolute -top-1 -right-1 flex size-5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
            <span className="relative inline-flex size-5 rounded-full bg-rose-500 text-white text-[10px] font-bold items-center justify-center">
              1
            </span>
          </span>
        )}
      </a>
    </div>
  )
}
