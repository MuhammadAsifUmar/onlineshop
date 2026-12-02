'use client'

import { useEffect, useState } from 'react'
import { Check, ShoppingBag, Loader2, MessageCircle, ChevronRight, User, Zap, CreditCard, Banknote, Package } from 'lucide-react'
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { useCart } from '@/lib/cart-store'
import { useCreateOrder, useSettings, usePaymentGateways } from '@/lib/queries'
import { useCustomer } from '@/lib/customer-store'
import { formatCurrency } from '@/lib/api'
import { toWhatsAppUrl } from '@/lib/settings'
import type { SettingsMap, PaymentGateway } from '@/lib/types'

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
  const customerProfile = useCustomer((s) => s.profile)
  const customerSignIn = useCustomer((s) => s.signIn)
  const [confirmedOrder, setConfirmedOrder] = useState<{ number: string; trackingToken?: string; total: number; paymentLabel?: string } | null>(null)

  const flatRate = parseFloat(settings?.shippingFlatRate ?? '5') || 0
  const freeThreshold = parseFloat(settings?.shippingFreeThreshold ?? '50') || 0

  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0)
  const qualifiesFreeShipping = freeThreshold > 0 && subtotal >= freeThreshold
  const shipping = items.length === 0 || qualifiesFreeShipping ? 0 : flatRate
  const total = subtotal + shipping

  // When the dialog closes, reset the confirmed order after a short delay (so the
  // animation doesn't jump). No setState-in-effect cascade because we only reset
  // when transitioning open → closed, not on every render.
  useEffect(() => {
    if (!open && confirmedOrder) {
      const t = setTimeout(() => setConfirmedOrder(null), 250)
      return () => clearTimeout(t)
    }
  }, [open, confirmedOrder])

  const handleClose = (nextOpen: boolean) => {
    onOpenChange(nextOpen)
    if (!nextOpen && confirmedOrder) {
      // exiting confirmation view → the timeout above will clear it
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="p-0 sm:max-w-2xl">
        {confirmedOrder ? (
          <ConfirmedView
            order={confirmedOrder}
            customerName={customerProfile?.name ?? ''}
            currency={currency}
            settings={settings}
            onContinue={() => handleClose(false)}
          />
        ) : (
          // The form is keyed by `open` so it remounts fresh each time the dialog opens,
          // picking up the latest customer profile as initial state — no effect needed.
          <CheckoutForm
            key={open ? 'open' : 'closed'}
            items={items}
            customerProfile={customerProfile}
            customerSignIn={customerSignIn}
            currency={currency}
            subtotal={subtotal}
            shipping={shipping}
            total={total}
            createOrder={createOrder}
            clearCart={clearCart}
            onConfirmed={(number, trackingToken, total, paymentLabel) => setConfirmedOrder({ number, trackingToken, total, paymentLabel })}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function CheckoutForm({
  items,
  customerProfile,
  customerSignIn,
  currency,
  subtotal,
  shipping,
  total,
  createOrder,
  clearCart,
  onConfirmed,
}: {
  items: any[]
  customerProfile: any
  customerSignIn: (p: any) => void
  currency: string
  subtotal: number
  shipping: number
  total: number
  createOrder: any
  clearCart: () => void
  onConfirmed: (number: string, trackingToken: string, total: number, paymentLabel?: string) => void
}) {
  const [form, setForm] = useState<FormState>(() => ({
    customerName: customerProfile?.name ?? '',
    customerEmail: customerProfile?.email ?? '',
    customerPhone: customerProfile?.phone ?? '',
    address: customerProfile?.address ?? '',
    city: customerProfile?.city ?? '',
    zip: customerProfile?.zip ?? '',
    notes: '',
  }))
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({})
  const [saveInfo, setSaveInfo] = useState(!customerProfile) // guests default to save; signed-in already have profile
  // Express mode = profile has all required fields → show a confirm banner
  const expressMode = !!(
    customerProfile &&
    customerProfile.name &&
    customerProfile.email &&
    customerProfile.phone &&
    customerProfile.address &&
    customerProfile.city &&
    customerProfile.zip
  )
  const [showEdit, setShowEdit] = useState(!expressMode) // signed-in customers with complete profile start in express view

  // Discount code state
  const [discountCode, setDiscountCode] = useState('')
  const [discountAmount, setDiscountAmount] = useState(0)
  const [discountInfo, setDiscountInfo] = useState<{ code: string; amount: number; description?: string } | null>(null)
  const [discountError, setDiscountError] = useState<string | null>(null)
  const [discountLoading, setDiscountLoading] = useState(false)

  // Payment method — admin-configured gateways (COD, JazzCash, Easypaisa, …)
  const { data: gateways } = usePaymentGateways(true)
  const [paymentMethod, setPaymentMethod] = useState<string>('')
  const activeGateways = (gateways ?? []).sort((a, b) => a.sortOrder - b.sortOrder)
  // Derived fallback: before the user picks anything, the first gateway (usually COD) applies.
  const effectiveMethod = paymentMethod || activeGateways[0]?.key || ''
  const selectedGateway = activeGateways.find((g) => g.key === effectiveMethod)

  const finalTotal = Math.max(0, total - discountAmount)

  const handleApplyDiscount = async () => {
    const code = discountCode.trim().toUpperCase()
    if (!code) {
      setDiscountError('Please enter a coupon code.')
      return
    }
    setDiscountLoading(true)
    setDiscountError(null)
    try {
      const res = await fetch('/api/discounts/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal }),
      })
      const data = await res.json()
      if (!res.ok || !data.valid) {
        setDiscountError(data.error || 'Invalid coupon code.')
        setDiscountAmount(0)
        setDiscountInfo(null)
        setDiscountLoading(false)
        return
      }
      setDiscountAmount(data.amount)
      setDiscountInfo({ code: data.code, amount: data.amount, description: data.description })
      toast.success(`Coupon applied: ${data.code}`, {
        description: `You saved Rs. ${data.amount.toLocaleString()}.`,
      })
      setDiscountLoading(false)
    } catch (err: any) {
      setDiscountError('Failed to validate coupon. Please try again.')
      setDiscountLoading(false)
    }
  }

  const handleRemoveDiscount = () => {
    setDiscountCode('')
    setDiscountAmount(0)
    setDiscountInfo(null)
    setDiscountError(null)
  }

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

    // If guest checked "save my info", persist their profile for next time
    if (saveInfo && !customerProfile && form.customerEmail.trim() && form.customerName.trim()) {
      customerSignIn({
        name: form.customerName.trim(),
        email: form.customerEmail.trim(),
        phone: form.customerPhone.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        zip: form.zip.trim(),
      })
    }

    createOrder.mutate(
      {
        customerName: form.customerName.trim(),
        customerEmail: form.customerEmail.trim(),
        customerPhone: form.customerPhone.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        zip: form.zip.trim(),
        notes: form.notes.trim() || undefined,
        // Optional checkout values must be omitted when they are not set.
        // Sending null makes the request fail the Zod string validation.
        paymentMethod: effectiveMethod || undefined,
        discountCode: discountInfo?.code || undefined,
        // SECURITY: Only send productId + qty. The server loads prices, names,
        // images, shopIds from the database — never trusts client-side values.
        items: items.map((i) => ({
          productId: i.productId,
          qty: i.qty,
        })),
        // Generate an idempotency key so accidental double-submit doesn't
        // create duplicate orders.
        idempotencyKey: `ck-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      },
      {
        onSuccess: (order: any) => {
          const number = order?.orderNumber ?? 'ORD'
          toast.success('Order placed!', {
            description: `Order ${number} confirmed. Thank you!`,
          })
          clearCart()
          onConfirmed(number, order?.trackingToken ?? '', finalTotal, selectedGateway?.displayName)
        },
        onError: (err: any) => {
          toast.error('Failed to place order', {
            description: err?.message ?? 'Please try again.',
          })
        },
      }
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex max-h-[88vh] flex-col">
      <DialogHeader className="border-b p-6 pb-4 shrink-0">
        <DialogTitle className="flex items-center gap-2">
          <ShoppingBag className="size-5 text-primary" />
          Checkout
        </DialogTitle>
        <DialogDescription>
          {expressMode && showEdit
            ? 'Your info is saved. Review and place your order — no need to re-enter anything.'
            : 'Enter your details to complete the order.'}
        </DialogDescription>
      </DialogHeader>

      <div className="flex-1 overflow-y-auto">
        {/* Express banner for signed-in customers */}
        {expressMode && (
          <div className="mx-6 mt-4 rounded-lg border-2 border-emerald-300 bg-emerald-50 p-3 flex items-center gap-3">
            <div className="size-9 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Zap className="size-4" />
            </div>
            <div className="min-w-0">
              <div className="font-medium text-emerald-900 text-sm">Express checkout</div>
              <div className="text-xs text-emerald-800">
                Hi {customerProfile.name.split(' ')[0]}! Your info is saved. Confirm the order below, or{' '}
                <button type="button" className="underline font-medium" onClick={() => setShowEdit(true)}>
                  edit details
                </button>
                .
              </div>
            </div>
          </div>
        )}

        {/* In express mode, show a read-only summary of saved info; click "edit" to reveal the form */}
        {expressMode && !showEdit ? (
          <div className="p-6 space-y-3">
            <div className="rounded-lg border bg-muted/30 p-4 text-sm">
              <div className="flex justify-between py-1">
                <span className="text-muted-foreground">Name</span>
                <span className="font-medium">{form.customerName}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-muted-foreground">Email</span>
                <span className="font-medium">{form.customerEmail}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-muted-foreground">Phone</span>
                <span className="font-medium">{form.customerPhone}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-muted-foreground">Address</span>
                <span className="font-medium text-right max-w-[60%]">
                  {form.address}{form.city ? `, ${form.city}` : ''}{form.zip ? ` · ${form.zip}` : ''}
                </span>
              </div>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={() => setShowEdit(true)}>
              <User className="size-4" /> Edit my details
            </Button>
          </div>
        ) : (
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

            {/* Save info for guests (signed-in customers already have a profile) */}
            {!customerProfile && (
              <div className="md:col-span-2 -mb-2">
                <label className="flex items-start gap-2.5 cursor-pointer rounded-md border bg-muted/30 p-3 text-sm">
                  <input
                    type="checkbox"
                    checked={saveInfo}
                    onChange={(e) => setSaveInfo(e.target.checked)}
                    className="mt-0.5 size-4 rounded border-border accent-primary"
                  />
                  <span>
                    <span className="font-medium">Save my info for next time</span>
                    <span className="block text-xs text-muted-foreground mt-0.5">
                      We&apos;ll remember your name, email, and address so your next order is just one click. You can manage this in{' '}
                      <a href="/account" className="text-primary hover:underline">My Account</a>.
                    </span>
                  </span>
                </label>
              </div>
            )}
          </div>
        )}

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

          {/* Payment method — admin-configured gateways (COD / JazzCash / Easypaisa / …) */}
          <div className="mt-3">
            <h4 className="mb-2 text-sm font-semibold">Payment method</h4>
            {activeGateways.length === 0 ? (
              <p className="rounded-md border border-dashed p-3 text-xs text-muted-foreground">
                No payment methods configured yet — the store will contact you to arrange payment.
              </p>
            ) : (
              <RadioGroup
                value={effectiveMethod}
                onValueChange={setPaymentMethod}
                className="gap-2"
                aria-label="Choose a payment method"
              >
                {activeGateways.map((g) => (
                  <GatewayOption key={g.key} gateway={g} selected={effectiveMethod === g.key} />
                ))}
              </RadioGroup>
            )}
            {/* Instructions for the chosen method (e.g. JazzCash/Easypaisa account details) */}
            {selectedGateway?.instructions && (
              <div className="mt-2 rounded-md border bg-muted/40 p-3 text-xs leading-relaxed text-muted-foreground">
                <span className="font-medium text-foreground">
                  {selectedGateway.displayName} — how to pay:
                </span>{' '}
                {selectedGateway.instructions}
                <span className="mt-1 block text-[11px]">
                  Your order is confirmed immediately; we verify the payment before dispatch.
                </span>
              </div>
            )}
          </div>

          {/* Discount code input */}
          <div className="mt-3">
            {discountInfo ? (
              <div className="flex items-center justify-between rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm">
                <div className="flex items-center gap-2">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="size-4 text-emerald-600 shrink-0" aria-hidden>
                    <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M13 5v2" strokeLinecap="round" strokeLinejoin="round"/><path d="M13 17v2" strokeLinecap="round" strokeLinejoin="round"/><path d="M13 11v2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  <div>
                    <span className="font-mono font-semibold text-emerald-800">{discountInfo.code}</span>
                    {discountInfo.description && (
                      <span className="text-xs text-emerald-700 ml-2">{discountInfo.description}</span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleRemoveDiscount}
                  className="text-xs text-emerald-700 hover:text-emerald-900 underline"
                >
                  Remove
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={discountCode}
                    onChange={(e) => {
                      setDiscountCode(e.target.value.toUpperCase())
                      setDiscountError(null)
                    }}
                    placeholder="Coupon code (e.g. WELCOME10)"
                    className="h-9 font-mono text-sm flex-1 rounded-md border border-input bg-background px-3 outline-none focus:ring-2 focus:ring-ring"
                    aria-label="Coupon code"
                  />
                  <button
                    type="button"
                    onClick={handleApplyDiscount}
                    disabled={discountLoading || items.length === 0}
                    className="h-9 px-3 rounded-md border text-sm font-medium hover:bg-accent disabled:opacity-50 transition-colors"
                  >
                    {discountLoading ? 'Checking…' : 'Apply'}
                  </button>
                </div>
                {discountError && (
                  <p className="text-xs text-destructive">{discountError}</p>
                )}
              </div>
            )}
          </div>

          <div className="mt-3 flex flex-col gap-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium">{formatCurrency(subtotal, currency)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Discount ({discountInfo?.code})</span>
                <span className="font-medium">−{formatCurrency(discountAmount, currency)}</span>
              </div>
            )}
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
              <span className="font-bold">{formatCurrency(finalTotal, currency)}</span>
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
            <>Place order · {formatCurrency(finalTotal, currency)}</>
          )}
        </Button>
      </div>
    </form>
  )
}

function ConfirmedView({
  order,
  customerName,
  currency,
  settings,
  onContinue,
}: {
  order: { number: string; trackingToken?: string; total: number; paymentLabel?: string }
  customerName: string
  currency: string
  settings?: SettingsMap
  onContinue: () => void
}) {
  return (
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
        Thank you, {customerName.split(' ')[0]}. Your order{' '}
        <span className="font-mono font-semibold text-foreground">{order.number}</span>{' '}
        has been received and is now being prepared.
      </p>
      <div className="w-full rounded-md border bg-muted/40 px-4 py-3 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Order total</span>
          <span className="font-semibold">{formatCurrency(order.total, currency)}</span>
        </div>
        {order.paymentLabel && (
          <div className="mt-1 flex items-center justify-between">
            <span className="text-muted-foreground">Payment method</span>
            <span className="font-semibold">{order.paymentLabel}</span>
          </div>
        )}
        {order.trackingToken && (
          <div className="mt-2 border-t pt-2">
            <div className="text-left text-muted-foreground">Secure tracking token</div>
            <div className="mt-1 break-all text-left font-mono text-xs font-semibold text-foreground">{order.trackingToken}</div>
          </div>
        )}
      </div>

      <WhatsAppConfirmCard
        orderNumber={order.number}
        customerName={customerName}
        total={order.total}
        settings={settings}
      />

      <div className="flex flex-col gap-2 w-full">
        <Button type="button" size="lg" className="w-full" asChild>
          <a href="/track" target="_blank" rel="noopener noreferrer">
            <Package className="size-4" />
            Track this order
          </a>
        </Button>
        <Button type="button" size="lg" variant="outline" className="w-full" onClick={onContinue}>
          <ShoppingBag className="size-4" />
          Continue shopping
        </Button>
      </div>
      <p className="text-xs text-muted-foreground text-center">
        Save your order number <span className="font-mono font-semibold">{order.number}</span> and secure tracking token — you can track it anytime at <a href="/track" className="text-primary hover:underline">/track</a>.
      </p>
    </div>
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

/**
 * A single payment gateway radio option (Daraz-style payment picker).
 * Shows the admin-configured display name, description, and icon.
 */
function GatewayOption({
  gateway,
  selected,
}: {
  gateway: PaymentGateway
  selected: boolean
}) {
  const id = `pay-${gateway.key}`
  const Icon = gateway.key === 'cod' ? Banknote : CreditCard
  return (
    <label
      htmlFor={id}
      className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors ${
        selected ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-muted/40'
      }`}
    >
      <RadioGroupItem value={gateway.key} id={id} className="mt-0.5" />
      <span className="flex min-w-0 flex-1 items-start gap-2.5">
        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-md text-sm"
          aria-hidden
        >
          {gateway.icon ? (
            <span className="text-lg leading-none">{gateway.icon}</span>
          ) : (
            <Icon className="size-4 text-primary" />
          )}
        </span>
        <span className="min-w-0">
          <span className="flex items-center gap-2 text-sm font-medium">
            {gateway.displayName}
            {gateway.isTestMode && (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                Test
              </span>
            )}
          </span>
          {gateway.description && (
            <span className="mt-0.5 block text-xs text-muted-foreground">
              {gateway.description}
            </span>
          )}
        </span>
      </span>
    </label>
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
  const whatsapp = toWhatsAppUrl(settings?.socialWhatsapp) || 'https://wa.me/923000000000'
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
