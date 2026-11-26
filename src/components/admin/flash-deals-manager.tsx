'use client'

import { useState } from 'react'
import { Plus, Pencil, Trash2, Zap, Timer, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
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
import { useFlashSales, useSaveFlashSale, useDeleteFlashSale, useProducts } from '@/lib/queries'
import { formatCurrency } from '@/lib/api'
import type { FlashSale } from '@/lib/types'

/**
 * Flash Deals manager (admin) — Daraz/Amazon-style lightning deals.
 * Pick a product, a discount %, and an end time; the storefront shows a
 * live countdown strip with the discounted price.
 */

type FormState = {
  id?: string
  title: string
  productId: string
  discountPercent: string
  startsAt: string // datetime-local value
  endsAt: string
  isActive: boolean
}

const toLocalInput = (iso: string) => {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

const EMPTY_FORM: FormState = {
  title: 'Flash Deals',
  productId: '',
  discountPercent: '20',
  startsAt: toLocalInput(new Date().toISOString()),
  endsAt: '',
  isActive: true,
}

function statusOf(deal: FlashSale): { label: string; className: string } {
  const now = Date.now()
  if (!deal.isActive) return { label: 'Paused', className: 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300' }
  if (new Date(deal.startsAt).getTime() > now) return { label: 'Scheduled', className: 'bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300' }
  if (new Date(deal.endsAt).getTime() < now) return { label: 'Expired', className: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300' }
  return { label: 'Live now', className: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' }
}

export function FlashDealsManager() {
  const { data: deals, isLoading } = useFlashSales(true)
  const { data: products } = useProducts({ active: 'all', limit: 300 })
  const save = useSaveFlashSale()
  const del = useDeleteFlashSale()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<FlashSale | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [deleteTarget, setDeleteTarget] = useState<FlashSale | null>(null)

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setDialogOpen(true)
  }

  const openEdit = (d: FlashSale) => {
    setEditing(d)
    setForm({
      id: d.id,
      title: d.title,
      productId: d.productId,
      discountPercent: String(d.discountPercent),
      startsAt: toLocalInput(d.startsAt),
      endsAt: toLocalInput(d.endsAt),
      isActive: d.isActive,
    })
    setDialogOpen(true)
  }

  const handleSave = () => {
    if (!form.productId) return toast.error('Select a product')
    const percent = Number(form.discountPercent)
    if (!Number.isFinite(percent) || percent <= 0 || percent > 90) {
      return toast.error('Discount must be between 1% and 90%')
    }
    if (!form.endsAt) return toast.error('End date & time is required')
    if (new Date(form.endsAt).getTime() <= new Date(form.startsAt).getTime()) {
      return toast.error('End time must be after the start time')
    }
    save.mutate(
      {
        id: form.id,
        title: form.title.trim() || 'Flash Deals',
        productId: form.productId,
        discountPercent: percent,
        startsAt: new Date(form.startsAt).toISOString(),
        endsAt: new Date(form.endsAt).toISOString(),
        isActive: form.isActive,
      },
      {
        onSuccess: () => {
          toast.success(editing ? 'Flash deal updated' : 'Flash deal created')
          setDialogOpen(false)
        },
        onError: (e: any) => toast.error('Save failed', { description: e.message }),
      }
    )
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    del.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success('Flash deal deleted')
        setDeleteTarget(null)
      },
    })
  }

  const toggleActive = (d: FlashSale, checked: boolean) => {
    save.mutate({ id: d.id, isActive: checked })
  }

  const productById = (id: string) => (products ?? []).find((p) => p.id === id)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Zap className="size-5 text-rose-500 fill-rose-500" />
            Flash Deals
          </h2>
          <p className="text-sm text-muted-foreground">
            Lightning deals with a live countdown on the storefront homepage.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="size-4" />
          New deal
        </Button>
      </div>

      {/* Stats row */}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Live now', value: (deals ?? []).filter((d) => statusOf(d).label === 'Live now').length },
          { label: 'Scheduled', value: (deals ?? []).filter((d) => statusOf(d).label === 'Scheduled').length },
          { label: 'Total deals', value: (deals ?? []).length },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{s.value}</div>
              <div className="text-xs text-muted-foreground">{s.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : (deals ?? []).length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-10 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-rose-100 text-rose-600">
              <Zap className="size-6" />
            </div>
            <div>
              <h3 className="font-medium">No flash deals yet</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Create your first lightning deal — it appears on the homepage with a countdown timer.
              </p>
            </div>
            <Button onClick={openCreate} variant="outline">
              <Plus className="size-4" />
              Create deal
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-lg border">
          <div className="hidden grid-cols-[auto_1fr_auto_auto_auto_auto] items-center gap-4 border-b bg-muted/40 px-4 py-2.5 text-xs font-medium uppercase tracking-wide text-muted-foreground md:grid">
            <span>Product</span>
            <span />
            <span>Deal price</span>
            <span>Window</span>
            <span>Status</span>
            <span className="text-right">Actions</span>
          </div>
          <ul className="divide-y">
            {(deals ?? []).map((d) => {
              const product = productById(d.productId)
              const price = product ? Math.round(product.price * (1 - d.discountPercent / 100)) : null
              const status = statusOf(d)
              return (
                <li
                  key={d.id}
                  className="grid grid-cols-[auto_1fr_auto] items-center gap-4 px-4 py-3 md:grid-cols-[auto_1fr_auto_auto_auto_auto]"
                >
                  <div className="size-12 shrink-0 overflow-hidden rounded-md border bg-muted">
                    {product?.image ? (
                      <img src={product.image} alt="" aria-hidden className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[9px] text-muted-foreground">N/A</div>
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {product?.name ?? 'Deleted product'}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {product ? `${formatCurrency(product.price, 'Rs. ')} → ` : ''}
                      <span className="font-semibold text-rose-600">-{d.discountPercent}%</span>
                      {price != null && ` = ${formatCurrency(price, 'Rs. ')}`}
                    </p>
                    <p className="text-xs text-muted-foreground md:hidden">
                      {new Date(d.startsAt).toLocaleDateString()} → {new Date(d.endsAt).toLocaleString()}
                    </p>
                  </div>

                  <span className="hidden text-sm font-semibold text-rose-600 md:block">
                    {price != null ? formatCurrency(price, 'Rs. ') : '—'}
                  </span>

                  <span className="hidden items-center gap-1 text-xs text-muted-foreground md:flex">
                    <Timer className="size-3.5" />
                    {new Date(d.endsAt).toLocaleString()}
                  </span>

                  <div className="hidden items-center gap-2 md:flex">
                    <Badge variant="secondary" className={status.className}>
                      {status.label}
                    </Badge>
                    <Switch
                      checked={d.isActive}
                      onCheckedChange={(checked) => toggleActive(d, checked)}
                      aria-label={`Toggle ${product?.name ?? 'deal'} active`}
                    />
                  </div>

                  <div className="flex items-center justify-end gap-1">
                    {product && (
                      <Button asChild variant="ghost" size="icon" className="size-8">
                        <a href={`/product/${product.slug}`} target="_blank" rel="noreferrer" aria-label="View product">
                          <ExternalLink className="size-4" />
                        </a>
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      onClick={() => openEdit(d)}
                      aria-label="Edit deal"
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 text-destructive hover:text-destructive"
                      onClick={() => setDeleteTarget(d)}
                      aria-label="Delete deal"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {/* Create / edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Zap className="size-5 text-rose-500 fill-rose-500" />
              {editing ? 'Edit flash deal' : 'New flash deal'}
            </DialogTitle>
            <DialogDescription>
              The deal price is the product price minus the discount %. Shown on the homepage with a countdown.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label htmlFor="deal-product">Product</Label>
              <Select
                value={form.productId}
                onValueChange={(v) => setForm((f) => ({ ...f, productId: v }))}
              >
                <SelectTrigger id="deal-product">
                  <SelectValue placeholder="Pick a product…" />
                </SelectTrigger>
                <SelectContent className="max-h-72">
                  {(products ?? []).map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name} — {formatCurrency(p.price, 'Rs. ')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {form.productId && productById(form.productId) && (
                <p className="text-xs text-muted-foreground">
                  Deal price:{' '}
                  <span className="font-semibold text-rose-600">
                    {formatCurrency(
                      Math.round(
                        productById(form.productId)!.price * (1 - Number(form.discountPercent || 0) / 100)
                      ),
                      'Rs. '
                    )}
                  </span>{' '}
                  (was {formatCurrency(productById(form.productId)!.price, 'Rs. ')})
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="deal-title">Section title</Label>
                <Input
                  id="deal-title"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Flash Deals"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="deal-percent">Discount %</Label>
                <Input
                  id="deal-percent"
                  type="number"
                  min={1}
                  max={90}
                  value={form.discountPercent}
                  onChange={(e) => setForm((f) => ({ ...f, discountPercent: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="deal-starts">Starts at</Label>
                <Input
                  id="deal-starts"
                  type="datetime-local"
                  value={form.startsAt}
                  onChange={(e) => setForm((f) => ({ ...f, startsAt: e.target.value }))}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="deal-ends">Ends at</Label>
                <Input
                  id="deal-ends"
                  type="datetime-local"
                  value={form.endsAt}
                  onChange={(e) => setForm((f) => ({ ...f, endsAt: e.target.value }))}
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <div className="text-sm font-medium">Active</div>
                <div className="text-xs text-muted-foreground">
                  Inactive deals never appear on the storefront.
                </div>
              </div>
              <Switch
                checked={form.isActive}
                onCheckedChange={(checked) => setForm((f) => ({ ...f, isActive: checked }))}
                aria-label="Deal active"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={save.isPending}>
              {save.isPending ? 'Saving…' : editing ? 'Save changes' : 'Create deal'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this flash deal?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.productId && productById(deleteTarget.productId)?.name} will stop
              being discounted immediately. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
