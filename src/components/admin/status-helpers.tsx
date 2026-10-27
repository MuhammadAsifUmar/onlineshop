'use client'

import type { Order } from '@/lib/types'

/** Tailwind classes for each order status badge. Avoids blue. */
export const STATUS_COLOR: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-900 border-amber-200',
  processing: 'bg-teal-100 text-teal-900 border-teal-200',
  shipped: 'bg-violet-100 text-violet-900 border-violet-200',
  delivered: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  cancelled: 'bg-rose-100 text-rose-900 border-rose-200',
}

export const STATUS_LABEL: Record<string, string> = {
  pending: 'Pending',
  processing: 'Processing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

export const ORDER_STATUSES: Order['status'][] = [
  'pending',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
]

/** Small status pill used in tables + dashboard. */
export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md border text-xs font-medium ${
        STATUS_COLOR[status] || 'bg-muted text-muted-foreground border'
      }`}
    >
      {STATUS_LABEL[status] || status}
    </span>
  )
}
