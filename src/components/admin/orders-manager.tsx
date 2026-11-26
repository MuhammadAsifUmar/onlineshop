'use client'

import { useState, useMemo } from 'react'
import { Search, Eye, Trash2, ShoppingCart, Mail, Phone, MapPin, Package, DollarSign, CheckCircle2, Printer } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table'
import { useOrders, useUpdateOrderStatus, useConfirmPayment, useDeleteOrder } from '@/lib/queries'
import { formatCurrency, formatShortDate } from '@/lib/api'
import type { Order, OrderItem } from '@/lib/types'
import { STATUS_COLOR, STATUS_LABEL, ORDER_STATUSES, StatusBadge, PaymentBadge, PAYMENT_STATUSES, PAYMENT_LABEL } from './status-helpers'
import { InvoicePrint } from './invoice-print'

function parseItems(order: Order): OrderItem[] {
  try {
    return JSON.parse(order.itemsJson || '[]') as OrderItem[]
  } catch {
    return []
  }
}

export function OrdersManager() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [viewing, setViewing] = useState<Order | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null)
  const [paymentTarget, setPaymentTarget] = useState<Order | null>(null)
  const [paymentStatus, setPaymentStatus] = useState<'unpaid' | 'received' | 'refunded'>('received')
  const [paymentMethod, setPaymentMethod] = useState('')
  const [paymentNotes, setPaymentNotes] = useState('')
  const [printTarget, setPrintTarget] = useState<Order | null>(null)

  const { data: orders, isLoading } = useOrders({
    status: statusFilter !== 'all' ? statusFilter : undefined,
    search: search.trim() || undefined,
  })
  const updateStatus = useUpdateOrderStatus()
  const confirmPayment = useConfirmPayment()
  const deleteOrder = useDeleteOrder()

  const handleStatusChange = (order: Order, status: string) => {
    updateStatus.mutate(
      { id: order.id, status },
      {
        onSuccess: () => {
          toast.success(`Order ${order.orderNumber} → ${STATUS_LABEL[status] || status}`)
          if (viewing?.id === order.id) {
            setViewing({ ...order, status: status as Order['status'] })
          }
        },
        onError: (e) => toast.error('Failed to update status', { description: e.message }),
      }
    )
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    deleteOrder.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success(`Order ${deleteTarget.orderNumber} deleted`)
        setDeleteTarget(null)
      },
      onError: (e) => toast.error('Failed to delete order', { description: e.message }),
    })
  }

  const openPaymentConfirm = (order: Order) => {
    setPaymentTarget(order)
    setPaymentStatus(order.paymentStatus === 'received' ? 'received' : 'received')
    setPaymentMethod(order.paymentMethod || 'cod')
    setPaymentNotes(order.paymentNotes || '')
  }

  const handleConfirmPayment = () => {
    if (!paymentTarget) return
    confirmPayment.mutate(
      {
        id: paymentTarget.id,
        paymentStatus,
        paymentMethod: paymentMethod || null,
        paymentNotes: paymentNotes.trim() || null,
        paymentConfirmedBy: 'admin',
      },
      {
        onSuccess: () => {
          toast.success(
            paymentStatus === 'received'
              ? `Payment confirmed for ${paymentTarget.orderNumber} — now counts as revenue.`
              : paymentStatus === 'refunded'
              ? `Marked ${paymentTarget.orderNumber} as refunded.`
              : `${paymentTarget.orderNumber} marked as awaiting payment.`
          )
          if (viewing?.id === paymentTarget.id) {
            setViewing({
              ...paymentTarget,
              paymentStatus,
              paymentMethod: paymentMethod || null,
              paymentNotes: paymentNotes.trim() || null,
            })
          }
          setPaymentTarget(null)
        },
        onError: (e) => toast.error('Failed to update payment', { description: e.message }),
      }
    )
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search by order #, name, email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              aria-label="Search orders"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-44" aria-label="Filter by status">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {ORDER_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {STATUS_LABEL[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        {isLoading
          ? 'Loading…'
          : `${orders?.length ?? 0} order${(orders?.length ?? 0) === 1 ? '' : 's'}`}
      </p>

      <Card className="py-0 overflow-hidden">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : !orders || orders.length === 0 ? (
          <div className="p-10 flex flex-col items-center justify-center gap-3 text-center">
            <div className="size-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center">
              <ShoppingCart className="size-6" />
            </div>
            <div>
              <div className="font-medium">No orders found</div>
              <p className="text-sm text-muted-foreground">
                {search || statusFilter !== 'all'
                  ? 'Try adjusting your filters.'
                  : 'Orders will appear here once customers check out.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead className="hidden sm:table-cell">Items</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden md:table-cell">Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((o) => {
                  const items = parseItems(o)
                  const units = items.reduce((n, i) => n + i.qty, 0)
                  return (
                    <TableRow key={o.id}>
                      <TableCell className="font-mono text-xs font-medium">
                        {o.orderNumber}
                      </TableCell>
                      <TableCell>
                        <div className="min-w-0">
                          <div className="font-medium truncate max-w-40">{o.customerName}</div>
                          <div className="text-xs text-muted-foreground truncate max-w-40">
                            {o.customerEmail}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-sm tabular-nums">
                        {units} {units === 1 ? 'unit' : 'units'}
                      </TableCell>
                      <TableCell className="font-medium tabular-nums">
                        {formatCurrency(o.total)}
                      </TableCell>
                      <TableCell>
                        <button
                          type="button"
                          onClick={() => openPaymentConfirm(o)}
                          className="inline-flex items-center gap-1 rounded transition hover:opacity-80"
                          title="Click to confirm payment received"
                        >
                          <PaymentBadge status={o.paymentStatus} />
                        </button>
                      </TableCell>
                      <TableCell>
                        <Select
                          value={o.status}
                          onValueChange={(v) => handleStatusChange(o, v)}
                        >
                          <SelectTrigger
                            className="h-8 w-32 border-transparent p-0 pl-2 focus:ring-1"
                            aria-label={`Change status for ${o.orderNumber}`}
                          >
                            <SelectValue>
                              <StatusBadge status={o.status} />
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {ORDER_STATUSES.map((s) => (
                              <SelectItem key={s} value={s}>
                                {STATUS_LABEL[s]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                        {formatShortDate(o.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {o.paymentStatus === 'unpaid' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openPaymentConfirm(o)}
                              className="h-8 gap-1 border-emerald-300 text-emerald-700 hover:bg-emerald-50"
                              aria-label={`Confirm payment for ${o.orderNumber}`}
                            >
                              <DollarSign className="size-3.5" />
                              Confirm
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setPrintTarget(o)}
                            aria-label={`Print invoice for ${o.orderNumber}`}
                            title="Print invoice / packing slip"
                          >
                            <Printer className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setViewing(o)}
                            aria-label={`View ${o.orderNumber}`}
                          >
                            <Eye className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleteTarget(o)}
                            aria-label={`Delete ${o.orderNumber}`}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      {/* Invoice / packing-slip print overlay */}
      {printTarget && <InvoicePrint order={printTarget} onClose={() => setPrintTarget(null)} />}

      {/* View order dialog */}
      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          {viewing && <OrderDetails order={viewing} onStatusChange={handleStatusChange} onPrint={() => setPrintTarget(viewing)} />}
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete order?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete order{' '}
              <strong>{deleteTarget?.orderNumber}</strong>. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleteOrder.isPending ? 'Deleting…' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Payment confirm dialog */}
      <Dialog open={!!paymentTarget} onOpenChange={(o) => !o && setPaymentTarget(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <DollarSign className="size-5 text-primary" />
              Confirm payment
            </DialogTitle>
            <DialogDescription>
              Mark payment as received for order{' '}
              <span className="font-mono font-semibold text-foreground">
                {paymentTarget?.orderNumber}
              </span>{' '}
              ({paymentTarget ? formatCurrency(paymentTarget.total, 'Rs. ') : ''}). Only confirmed
              payments count toward dashboard revenue.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="rounded-md border bg-muted/30 p-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Customer</span>
                <span className="font-medium">{paymentTarget?.customerName}</span>
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-muted-foreground">Order total</span>
                <span className="font-semibold tabular-nums">
                  {paymentTarget ? formatCurrency(paymentTarget.total, 'Rs. ') : ''}
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pay-status">Payment status</Label>
              <Select value={paymentStatus} onValueChange={(v) => setPaymentStatus(v as any)}>
                <SelectTrigger id="pay-status" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {PAYMENT_LABEL[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pay-method">Payment method</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger id="pay-method" className="w-full">
                  <SelectValue placeholder="Select method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cod">Cash on Delivery</SelectItem>
                  <SelectItem value="jazzcash">JazzCash</SelectItem>
                  <SelectItem value="easypaisa">Easypaisa</SelectItem>
                  <SelectItem value="raast">Raast</SelectItem>
                  <SelectItem value="banktransfer">Bank Transfer</SelectItem>
                  <SelectItem value="stripe">Stripe (Card)</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pay-notes">Notes (how you received it)</Label>
              <Textarea
                id="pay-notes"
                value={paymentNotes}
                onChange={(e) => setPaymentNotes(e.target.value)}
                rows={3}
                placeholder="e.g. COD collected by TCS rider on Nov 12 / Easypaisa transfer ref #12345 / Bank deposit confirmed"
              />
              <p className="text-xs text-muted-foreground">
                This note is recorded with the order for your records.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setPaymentTarget(null)}>Cancel</Button>
            <Button onClick={handleConfirmPayment} disabled={confirmPayment.isPending}>
              {confirmPayment.isPending ? (
                <>Saving…</>
              ) : paymentStatus === 'received' ? (
                <><CheckCircle2 className="size-4" /> Confirm received</>
              ) : paymentStatus === 'refunded' ? (
                <>Mark as refunded</>
              ) : (
                <>Mark as unpaid</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function OrderDetails({
  order,
  onStatusChange,
  onPrint,
}: {
  order: Order
  onStatusChange: (order: Order, status: string) => void
  onPrint: () => void
}) {
  const items = useMemo(() => parseItems(order), [order])
  const units = items.reduce((n, i) => n + i.qty, 0)

  return (
    <>
      <DialogHeader>
        <div className="flex items-start justify-between gap-3 pr-8">
          <div className="min-w-0">
            <DialogTitle className="font-mono text-base">{order.orderNumber}</DialogTitle>
            <DialogDescription>
              Placed {formatShortDate(order.createdAt)} · {units}{' '}
              {units === 1 ? 'unit' : 'units'}
            </DialogDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onPrint} className="gap-1.5">
              <Printer className="size-3.5" />
              Invoice
            </Button>
            <StatusBadge status={order.status} />
          </div>
        </div>
      </DialogHeader>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Customer */}
        <Card className="p-4 space-y-2">
          <h3 className="text-sm font-semibold flex items-center gap-1.5">
            <Package className="size-4" /> Customer
          </h3>
          <div className="text-sm space-y-1">
            <div className="font-medium">{order.customerName}</div>
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Mail className="size-3.5" />
              <a href={`mailto:${order.customerEmail}`} className="hover:text-foreground hover:underline truncate">
                {order.customerEmail}
              </a>
            </div>
            {order.customerPhone && (
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <Phone className="size-3.5" />
                {order.customerPhone}
              </div>
            )}
          </div>
        </Card>

        {/* Shipping */}
        <Card className="p-4 space-y-2">
          <h3 className="text-sm font-semibold flex items-center gap-1.5">
            <MapPin className="size-4" /> Shipping address
          </h3>
          <address className="text-sm not-italic text-muted-foreground leading-relaxed">
            {order.address}
            <br />
            {order.city}, {order.zip}
          </address>
          {order.notes && (
            <>
              <Separator className="my-2" />
              <div className="text-xs text-muted-foreground">
                <span className="font-medium text-foreground">Note:</span> {order.notes}
              </div>
            </>
          )}
        </Card>
      </div>

      {/* Items */}
      <div className="rounded-lg border overflow-hidden">
        <div className="bg-muted/50 px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Items ({items.length})
        </div>
        <ul className="divide-y">
          {items.map((it, i) => (
            <li key={i} className="flex items-center gap-3 p-3">
              <div className="size-12 rounded-md overflow-hidden border bg-muted shrink-0">
                {it.image && (
                  <img
                    src={it.image}
                    alt={it.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-sm truncate">{it.name}</div>
                <div className="text-xs text-muted-foreground truncate">
                  {it.shopName} · {formatCurrency(it.price)} × {it.qty}
                </div>
              </div>
              <div className="font-medium tabular-nums text-sm shrink-0">
                {formatCurrency(it.price * it.qty)}
              </div>
            </li>
          ))}
        </ul>
        <Separator />
        <div className="bg-muted/30 p-3 space-y-1.5 text-sm">
          <div className="flex justify-between text-muted-foreground">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatCurrency(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-muted-foreground">
            <span>Shipping</span>
            <span className="tabular-nums">
              {order.shipping === 0 ? 'Free' : formatCurrency(order.shipping)}
            </span>
          </div>
          <Separator />
          <div className="flex justify-between font-semibold text-base">
            <span>Total</span>
            <span className="tabular-nums">{formatCurrency(order.total)}</span>
          </div>
        </div>
      </div>

      {/* Status update */}
      <div className="flex items-center gap-3 pt-1">
        <label htmlFor="order-status" className="text-sm font-medium">
          Update status
        </label>
        <Select
          value={order.status}
          onValueChange={(v) => onStatusChange(order, v)}
        >
          <SelectTrigger id="order-status" className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ORDER_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {STATUS_LABEL[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </>
  )
}
