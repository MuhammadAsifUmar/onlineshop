'use client'

import { useEffect, useRef } from 'react'
import { Printer, X, Package, MessageCircle, Phone, Mail, MapPin } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useSettings } from '@/lib/queries'
import { toWhatsAppUrl } from '@/lib/settings'
import { formatCurrency, formatShortDate } from '@/lib/api'
import { StoreLogo } from '@/components/shared/store-logo'
import type { Order, OrderItem } from '@/lib/types'

/**
 * InvoicePrint — a full-screen, A4-friendly invoice + packing slip for order
 * fulfillment. Rendered as an overlay; window.print() fires automatically and
 * only the invoice area is printed (see print CSS in globals.css).
 *
 * Everything on the invoice comes from admin-controlled data:
 *   - logo, store name, contacts, WhatsApp, thank-you note → Settings
 *   - order details, items, totals, payment → the Order record
 */

const PAYMENT_LABELS: Record<string, string> = {
  cod: 'Cash on Delivery',
  jazzcash: 'JazzCash',
  easypaisa: 'Easypaisa',
  raast: 'Raast',
  banktransfer: 'Bank Transfer',
  stripe: 'Card (Stripe)',
}

function parseItems(order: Order): OrderItem[] {
  try {
    return JSON.parse(order.itemsJson || '[]') as OrderItem[]
  } catch {
    return []
  }
}

/** Decorative barcode-style strip (visual only) — order number is printed below it. */
function BarcodeStrip({ value }: { value: string }) {
  // Deterministic pseudo-random bar widths from the order number.
  const bars: number[] = []
  let seed = 0
  for (let i = 0; i < value.length; i++) seed = (seed * 31 + value.charCodeAt(i)) % 997
  for (let i = 0; i < 44; i++) {
    seed = (seed * 37 + 11) % 1000
    bars.push(seed % 4 === 0 ? 3 : seed % 3 === 0 ? 2 : 1)
  }
  return (
    <div className="flex items-end gap-[2px] h-10" aria-hidden>
      {bars.map((w, i) => (
        <span
          key={i}
          className="inline-block bg-black"
          style={{ width: `${w}px`, height: i % 7 === 3 ? '70%' : '100%' }}
        />
      ))}
    </div>
  )
}

export function InvoicePrint({ order, onClose }: { order: Order; onClose: () => void }) {
  const { data: settings } = useSettings()
  const printed = useRef(false)
  const items = parseItems(order)
  const units = items.reduce((n, i) => n + i.qty, 0)

  const storeName = settings?.storeName || process.env.NEXT_PUBLIC_STORE_NAME || "Marketplace"
  const storeTagline = settings?.storeTagline || 'Authentic KPK, delivered nationwide.'
  const currency = settings?.currency || '$'
  const whatsapp = toWhatsAppUrl(settings?.socialWhatsapp)
  const email = settings?.footerEmail
  const phone = settings?.footerPhone
  const address = settings?.footerAddress
  const invoiceNote =
    settings?.invoiceNote ||
    'Thank you for shopping with us! Questions about this order? WhatsApp us — we reply fast.'
  const paymentLabel = order.paymentMethod ? PAYMENT_LABELS[order.paymentMethod] || order.paymentMethod : '—'
  const paymentStatus = (order.paymentStatus || 'unpaid').toUpperCase()

  // Fire the print dialog once the overlay has painted.
  useEffect(() => {
    if (printed.current) return
    printed.current = true
    const id = setTimeout(() => window.print(), 150)
    // Escape closes the overlay.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(id)
      window.removeEventListener('keydown', onKey)
    }
  }, [onClose])

  return (
    <div
      id="invoice-print-root"
      className="fixed inset-0 z-[100] overflow-auto bg-neutral-200/80 backdrop-blur-sm print:block print:bg-white print:overflow-visible print:backdrop-blur-none"
      role="dialog"
      aria-modal="true"
      aria-label={`Invoice for order ${order.orderNumber}`}
    >
      {/* Screen-only toolbar */}
      <div className="no-print sticky top-0 z-10 flex items-center justify-between gap-3 border-b bg-background/95 backdrop-blur px-4 py-3 shadow-sm">
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate">Invoice · {order.orderNumber}</p>
          <p className="text-xs text-muted-foreground">
            {units} {units === 1 ? 'unit' : 'units'} · {formatCurrency(order.total, currency)}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="size-4" />
            Print again
          </Button>
          <Button size="sm" onClick={onClose}>
            <X className="size-4" />
            Close
          </Button>
        </div>
      </div>

      {/* A4 sheet */}
      <div className="mx-auto my-4 w-full max-w-[210mm] bg-white p-6 text-neutral-900 shadow-xl print:my-0 print:max-w-none print:p-0 print:shadow-none sm:p-8">
        {/* Header: brand + invoice meta */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-neutral-900 pb-4">
          <div className="flex items-center gap-3">
            <StoreLogo className="size-14 rounded-lg border-neutral-300" iconClassName="size-8" alt={`${storeName} logo`} />
            <div>
              <h1 className="text-xl font-bold tracking-tight leading-tight">{storeName}</h1>
              <p className="text-xs text-neutral-600">{storeTagline}</p>
              <div className="mt-1 space-y-0.5 text-[11px] leading-snug text-neutral-600">
                {phone && (
                  <div className="flex items-center gap-1">
                    <Phone className="size-3" /> {phone}
                  </div>
                )}
                {whatsapp && (
                  <div className="flex items-center gap-1">
                    <MessageCircle className="size-3" /> {whatsapp.replace('https://wa.me/', '+')}
                  </div>
                )}
                {email && (
                  <div className="flex items-center gap-1">
                    <Mail className="size-3" /> {email}
                  </div>
                )}
                {address && (
                  <div className="flex items-center gap-1">
                    <MapPin className="size-3" /> {address}
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-extrabold uppercase tracking-widest text-neutral-900">
              Invoice
            </div>
            <div className="mt-1 text-xs text-neutral-600">
              <span className="font-semibold text-neutral-900">{order.orderNumber}</span>
            </div>
            <div className="text-xs text-neutral-600">Date: {formatShortDate(order.createdAt)}</div>
            <div className="mt-1.5">
              <span
                className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                  paymentStatus === 'RECEIVED'
                    ? 'bg-emerald-100 text-emerald-800'
                    : paymentStatus === 'REFUNDED'
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {paymentStatus}
              </span>
            </div>
          </div>
        </div>

        {/* Bill-to / shipment grid */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded border border-neutral-300 p-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">
              Ship to
            </p>
            <div className="mt-1 text-sm font-semibold">{order.customerName}</div>
            <div className="text-xs text-neutral-700 leading-relaxed">
              {order.customerPhone && <div>Phone: {order.customerPhone}</div>}
              {order.customerEmail && <div>{order.customerEmail}</div>}
              <div className="mt-0.5">
                {order.address}
                <br />
                {order.city} {order.zip}
              </div>
            </div>
          </div>
          <div className="rounded border border-neutral-300 p-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">
              Payment &amp; shipping
            </p>
            <div className="mt-1 space-y-0.5 text-xs text-neutral-700">
              <div>
                <span className="font-semibold">Method:</span> {paymentLabel}
              </div>
              <div>
                <span className="font-semibold">Status:</span>{' '}
                {paymentStatus === 'RECEIVED' ? 'Paid / Received' : paymentStatus === 'REFUNDED' ? 'Refunded' : 'To collect'}
              </div>
              {order.paymentNotes && (
                <div>
                  <span className="font-semibold">Note:</span> {order.paymentNotes}
                </div>
              )}
              {order.notes && (
                <div>
                  <span className="font-semibold">Customer note:</span> {order.notes}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Items table */}
        <table className="mt-4 w-full border-collapse text-xs">
          <thead>
            <tr className="bg-neutral-100 text-left">
              <th className="border border-neutral-300 px-2 py-1.5 font-semibold" style={{ width: '52%' }}>
                Item
              </th>
              <th className="border border-neutral-300 px-2 py-1.5 font-semibold">Shop</th>
              <th className="border border-neutral-300 px-2 py-1.5 text-right font-semibold">Unit price</th>
              <th className="border border-neutral-300 px-2 py-1.5 text-center font-semibold">Qty</th>
              <th className="border border-neutral-300 px-2 py-1.5 text-right font-semibold">Total</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it, i) => (
              <tr key={i} className="avoid-break">
                <td className="border border-neutral-300 px-2 py-1.5">
                  <span className="font-medium">{it.name}</span>
                </td>
                <td className="border border-neutral-300 px-2 py-1.5 text-neutral-600">{it.shopName}</td>
                <td className="border border-neutral-300 px-2 py-1.5 text-right tabular-nums">
                  {formatCurrency(it.price, currency)}
                </td>
                <td className="border border-neutral-300 px-2 py-1.5 text-center tabular-nums">{it.qty}</td>
                <td className="border border-neutral-300 px-2 py-1.5 text-right font-medium tabular-nums">
                  {formatCurrency(it.price * it.qty, currency)}
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={5} className="border border-neutral-300 px-2 py-3 text-center text-neutral-500">
                  No items recorded
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Totals */}
        <div className="mt-3 flex justify-end">
          <div className="w-full max-w-64 space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-neutral-600">Subtotal ({units} {units === 1 ? 'unit' : 'units'})</span>
              <span className="tabular-nums">{formatCurrency(order.subtotal, currency)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount{order.discountCode ? ` (${order.discountCode})` : ''}</span>
                <span className="tabular-nums">−{formatCurrency(order.discountAmount, currency)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-neutral-600">Shipping</span>
              <span className="tabular-nums">
                {order.shipping === 0 ? 'Free' : formatCurrency(order.shipping, currency)}
              </span>
            </div>
            <div className="flex justify-between border-t-2 border-neutral-900 pt-1 text-sm font-bold">
              <span>Grand total</span>
              <span className="tabular-nums">{formatCurrency(order.total, currency)}</span>
            </div>
            {paymentStatus !== 'RECEIVED' && order.paymentMethod === 'cod' && (
              <div className="flex justify-between rounded bg-amber-50 px-2 py-1 font-semibold text-amber-800">
                <span>Amount to collect on delivery</span>
                <span className="tabular-nums">{formatCurrency(order.total, currency)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Packing area */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded border border-dashed border-neutral-400 p-3">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-neutral-500">
              <Package className="size-3" /> Packer&apos;s checklist
            </p>
            <ul className="mt-1.5 space-y-1 text-[11px] text-neutral-700">
              {items.map((it, i) => (
                <li key={i} className="flex items-center gap-2">
                  <span className="inline-block size-3 rounded-sm border border-neutral-500" />
                  {it.name} × {it.qty}
                </li>
              ))}
            </ul>
            <div className="mt-3 flex justify-between text-[10px] text-neutral-500">
              <span>Packed by: ____________</span>
              <span>Date: ____________</span>
            </div>
          </div>
          <div className="flex flex-col items-center justify-center gap-1.5 rounded border border-neutral-300 p-3">
            <BarcodeStrip value={order.orderNumber} />
            <p className="font-mono text-xs font-semibold tracking-widest">{order.orderNumber}</p>
            <p className="text-[10px] text-neutral-500">Scan / quote this number for support</p>
          </div>
        </div>

        {/* Footer note */}
        <div className="mt-5 border-t border-neutral-300 pt-3 text-center">
          <p className="text-xs text-neutral-700">{invoiceNote}</p>
          {whatsapp && (
            <p className="mt-0.5 text-[11px] text-neutral-500">
              WhatsApp: {whatsapp.replace('https://wa.me/', '+')}
              {phone ? ` · Phone: ${phone}` : ''}
            </p>
          )}
          <p className="mt-1 text-[10px] uppercase tracking-widest text-neutral-400">
            {storeName} · {order.orderNumber} · {formatShortDate(order.createdAt)}
          </p>
        </div>
      </div>
    </div>
  )
}
