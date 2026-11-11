'use client'

import { useEffect, useState } from 'react'
import { Check, ShoppingBag, Loader2, MessageCircle, ChevronRight } from 'lucide-react'
import { toast } from 'sonner'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { useCart } from '@/lib/cart-store'
import { useCreateOrder, useSettings } from '@/lib/queries'
import { formatCurrency } from '@/lib/api'
import type { SettingsMap } from '@/lib/types'

type Props = {
  open: boolean
  onOpenChange: (open: boolean) => void
  currency?: string
  settings?: SettingsMap
}

type FormState = {
  customerName: string
  customerEmail: string
  customerPhone: string
  address: string
  city: string
  zip: string
  notes: string
}

const EMPTY: FormState = {
  customerName: '',
  customerEmail: '',
  customerPhone: '',
  address: '',
  city: '',
  zip: '',
  notes: '',
}

export function CheckoutModal({ open, onOpenChange, currency = '$', settings }: Props) {
  const items = useCart((s) => s.items)
  const clearCart = useCart((s) => s.clearCart)
  const createOrder = useCreateOrder()
  const [form, setForm] = useState<FormState>(EMPTY)
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({})
  const [confirmedOrder, setConfirmedOrder] = useState<{ number: string; total: number } | null>(null)

  const flatRate = parseFloat(settings?.shippingFlatRate ?? '5') || 0
  const freeThreshold = parseFloat(settings?.shippingFreeThreshold ?? '50') || 0

  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0)
  const qualifiesFreeShipping = freeThreshold > 0 && subtotal >= freeThreshold
  const shipping = items.length === 0 || qualifiesFreeShipping ? 0 : flatRate
  const total = subtotal + shipping

  useEffect(() => {
    if (!open) {
      // small delay so closing animation doesn't reset confirmation state visually
      const t = setTimeout(() => {
        if (confirmedOrder) setConfirmedOrder(null)
        setErrors({})
      }, 250)
      return () => clearTimeout(t)
    }
  }, [open, confirmedOrder])

  const set = (key: keyof FormState, value: string) => {
    setForm((f) => ({ ...f, [key]: value }))
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const validate = (): boolean => {
    const next: Partial<Record<keyof FormState, string>> = {}
    if (!form.customerName.trim()) next.customerName = 'Required'
    if (!form.customerEmail.trim()) next.customerEmail = 'Required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.customerEmail))
      next.customerEmail = 'Invalid email'
    if (!form.customerPhone.trim()) next.customerPhone = 'Required'
    if (!form.address.trim()) next.address = 'Required'
    if (!form.city.trim()) next.city = 'Required'
    if (!form.zip.trim()) next.zip = 'Required'
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (items.length === 0) return
    if (!validate()) return

    createOrder.mutate(
      {
        customerName: form.customerName.trim(),
        customerEmail: form.customerEmail.trim(),
        customerPhone: form.customerPhone.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        zip: form.zip.trim(),
        notes: form.notes.trim() || undefined,
        items: items.map((i) => ({
          productId: i.productId,
          name: i.name,
          image: i.image,
          price: i.price,
          qty: i.qty,
          shopId: i.shopId,
          shopName: i.shopName,
        })),
      },
      {
        onSuccess: (order: any) => {
          const number = order?.orderNumber ?? 'ORD'
          toast.success('Order placed!', {
            description: `Order ${number} confirmed. Thank you!`,
          })
          setConfirmedOrder({ number, total })
          clearCart()
        },
        onError: (err: any) => {
          toast.error('Failed to place order', {
            description: err?.message ?? 'Please try again.',
          })
        },
      }
    )
  }

  const handleClose = (open: boolean) => {
    onOpenChange(open)
    if (!open && confirmedOrder) {
      // exiting confirmation view → reset
      setForm(EMPTY)
      setConfirmedOrder(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="p-0 sm:max-w-2xl">
        {confirmedOrder ? (
          <div className="flex flex-col items-center gap-4 p-8 text-center">
            <div className="flex size-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <Check className="size-8" strokeWidth={2.5} />
            </div>
            <DialogHeader className="sr-only">
              <DialogTitle>Order confirmed</DialogTitle>
              <DialogDescription>Your order has been placed successfully.</DialogDescription>
            </DialogHeader>
            <h2 className="text-xl font-semibold">Order confirmed!</h2>
            <p className="text-sm text-muted-foreground">
              Thank you, {form.customerName.split(' ')[0]}. Your order{' '}
              <span className="font-mono font-semibold text-foreground">
                {confirmedOrder.number}
              </span>{' '}
              has been received and is now being prepared.
            </p>
            <div className="w-full rounded-md border bg-muted/40 px-4 py-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Order total</span>
                <span className="font-semibold">
                  {formatCurrency(confirmedOrder.total, currency)}
                </span>
              </div>
            </div>

            {/* WhatsApp confirm CTA */}
            <WhatsAppConfirmCard
              orderNumber={confirmedOrder.number}
              customerName={form.customerName}
              total={confirmedOrder.total}
              settings={settings}
            />

            <Button
              type="button"
              size="lg"
              className="w-full"
              onClick={() => handleClose(false)}
            >
              Continue shopping
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex max-h-[88vh] flex-col">
            <DialogHeader className="border-b p-6 pb-4 shrink-0">
              <DialogTitle className="flex items-center gap-2">
                <ShoppingBag className="size-5 text-primary" />
                Checkout
              </DialogTitle>
              <DialogDescription>
                Enter your details to complete the order.
              </DialogDescription>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto">
              <div className="grid gap-5 p-6 md:grid-cols-2">
                <Field
                  label="Full name"
                  required
                  error={errors.customerName}
                  htmlFor="co-name"
                >
                  <Input
                    id="co-name"
                    value={form.customerName}
                    onChange={(e) => set('customerName', e.target.value)}
                    autoComplete="name"
                    placeholder="Jane Doe"
                  />
                </Field>
                <Field
                  label="Email"
                  required
                  error={errors.customerEmail}
                  htmlFor="co-email"
                >
                  <Input
                    id="co-email"
                    type="email"
                    value={form.customerEmail}
                    onChange={(e) => set('customerEmail', e.target.value)}
                    autoComplete="email"
                    placeholder="jane@example.com"
                  />
                </Field>
                <Field
                  label="Phone"
                  required
                  error={errors.customerPhone}
                  htmlFor="co-phone"
                >
                  <Input
                    id="co-phone"
                    value={form.customerPhone}
                    onChange={(e) => set('customerPhone', e.target.value)}
                    autoComplete="tel"
                    placeholder="+1 555 123 4567"
                  />
                </Field>
                <Field
                  label="ZIP / Postal code"
                  required
                  error={errors.zip}
                  htmlFor="co-zip"
                >
                  <Input
                    id="co-zip"
                    value={form.zip}
                    onChange={(e) => set('zip', e.target.value)}
                    autoComplete="postal-code"
                    placeholder="10001"
                  />
                </Field>
                <Field
                  label="Street address"
                  required
                  error={errors.address}
                  htmlFor="co-address"
                  className="md:col-span-2"
                >
                  <Input
                    id="co-address"
                    value={form.address}
                    onChange={(e) => set('address', e.target.value)}
                    autoComplete="street-address"
                    placeholder="123 Marketplace Ave"
                  />
                </Field>
                <Field
                  label="City"
                  required
                  error={errors.city}
                  htmlFor="co-city"
                >
                  <Input
                    id="co-city"
                    value={form.city}
                    onChange={(e) => set('city', e.target.value)}
                    autoComplete="address-level2"
                    placeholder="New York"
                  />
                </Field>
                <Field
                  label="Order notes (optional)"
                  htmlFor="co-notes"
                  className="md:col-span-2"
                >
                  <Textarea
                    id="co-notes"
                    value={form.notes}
                    onChange={(e) => set('notes', e.target.value)}
                    placeholder="Delivery instructions, gift message, etc."
                    className="min-h-20"
                  />
                </Field>
              </div>

              {/* Order summary */}
              <div className="px-6 pb-6">
                <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
                  Order summary
                </h3>
                <ul className="flex flex-col gap-2 rounded-md border p-3">
                  {items.map((i) => (
                    <li key={i.productId} className="flex items-center gap-3 text-sm">
                      <span className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-md border bg-muted">
                        {i.image ? (
                          <img src={i.image} alt="" className="h-full w-full object-cover" />
                        ) : null}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 font-medium">{i.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {i.qty} × {formatCurrency(i.price, currency)} · {i.shopName}
                        </p>
                      </div>
                      <span className="font-medium">
                        {formatCurrency(i.price * i.qty, currency)}
                      </span>
                    </li>
                  ))}
                  {items.length === 0 && (
                    <li className="py-2 text-sm text-muted-foreground">Your cart is empty.</li>
                  )}
                </ul>

                <div className="mt-3 flex flex-col gap-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="font-medium">{formatCurrency(subtotal, currency)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Shipping</span>
                    {shipping === 0 ? (
                      <span className="font-medium text-emerald-600">Free</span>
                    ) : (
                      <span className="font-medium">{formatCurrency(shipping, currency)}</span>
                    )}
                  </div>
                  <Separator className="my-1" />
                  <div className="flex items-center justify-between text-base">
                    <span className="font-semibold">Total</span>
                    <span className="font-bold">{formatCurrency(total, currency)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t p-4 shrink-0 bg-background">
              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={createOrder.isPending || items.length === 0}
              >
                {createOrder.isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Placing order…
                  </>
                ) : (
                  <>Place order · {formatCurrency(total, currency)}</>
                )}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

function Field({
  label,
  htmlFor,
  required,
  error,
  className = '',
  children,
}: {
  label: string
  htmlFor: string
  required?: boolean
  error?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <Label htmlFor={htmlFor}>
        {label}
        {required && <span className="ml-0.5 text-destructive">*</span>}
      </Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}

function WhatsAppConfirmCard({
  orderNumber,
  customerName,
  total,
  settings,
}: {
  orderNumber: string
  customerName: string
  total: number
  settings?: SettingsMap
}) {
  const whatsapp = settings?.socialWhatsapp || 'https://wa.me/923000000000'
  const message = `Assalamualaikum! I just placed an order on your website and want to confirm it.

Order number: ${orderNumber}
Name: ${customerName}
Total: Rs. ${total.toFixed(0)}

Please confirm my order. JazakAllah!`
  const url = `${whatsapp}?text=${encodeURIComponent(message)}`

  return (
    <div className="w-full rounded-lg border-2 border-emerald-300 bg-emerald-50 p-4 text-left">
      <div className="flex items-start gap-3">
        <div className="size-10 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
          <MessageCircle className="size-5" />
        </div>
        <div className="flex-1">
          <h3 className="font-medium text-emerald-900">Please message us to confirm your order</h3>
          <p className="text-sm text-emerald-800 mt-1">
            Send us your order number on WhatsApp and we&apos;ll confirm it right away. This helps
            us prevent fake orders and ensures your parcel ships on time.
          </p>
          <Button asChild className="mt-3 bg-emerald-600 hover:bg-emerald-700 text-white w-full">
            <a href={url} target="_blank" rel="noopener noreferrer">
              <MessageCircle className="size-4" />
              Confirm order on WhatsApp
              <ChevronRight className="size-4" />
            </a>
          </Button>
        </div>
      </div>
    </div>
  )
}
