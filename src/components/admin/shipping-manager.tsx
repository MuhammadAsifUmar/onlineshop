'use client'

import { useState } from 'react'
import { Plus, Pencil, Trash2, Truck, GripVertical, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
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
import { useCouriers, useSaveCourier, useDeleteCourier } from '@/lib/queries'
import { formatCurrency } from '@/lib/api'
import type { ShippingCourier } from '@/lib/types'

type FormState = {
  id?: string
  name: string
  slug: string
  code: string
  trackingUrl: string
  rateFlat: string
  rateFreeThreshold: string
  estimatedDays: string
  isActive: boolean
  sortOrder: string
}

const EMPTY_FORM: FormState = {
  name: '',
  slug: '',
  code: '',
  trackingUrl: '',
  rateFlat: '200',
  rateFreeThreshold: '4000',
  estimatedDays: '2-4 days',
  isActive: true,
  sortOrder: '0',
}

export function ShippingManager() {
  const { data: couriers, isLoading } = useCouriers()
  const save = useSaveCourier()
  const del = useDeleteCourier()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<ShippingCourier | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [deleteTarget, setDeleteTarget] = useState<ShippingCourier | null>(null)

  const openCreate = () => {
    setEditing(null)
    setForm({ ...EMPTY_FORM, sortOrder: String((couriers?.length ?? 0) + 1) })
    setDialogOpen(true)
  }

  const openEdit = (c: ShippingCourier) => {
    setEditing(c)
    setForm({
      id: c.id,
      name: c.name,
      slug: c.slug,
      code: c.code ?? '',
      trackingUrl: c.trackingUrl,
      rateFlat: String(c.rateFlat),
      rateFreeThreshold: String(c.rateFreeThreshold),
      estimatedDays: c.estimatedDays,
      isActive: c.isActive,
      sortOrder: String(c.sortOrder),
    })
    setDialogOpen(true)
  }

  const handleSave = () => {
    if (!form.name.trim()) return toast.error('Name is required')
    if (!form.slug.trim()) return toast.error('Slug is required')
    save.mutate(
      {
        id: form.id,
        name: form.name.trim(),
        slug: form.slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-'),
        code: form.code.trim() || null,
        trackingUrl: form.trackingUrl.trim(),
        rateFlat: Number(form.rateFlat || 0),
        rateFreeThreshold: Number(form.rateFreeThreshold || 0),
        estimatedDays: form.estimatedDays.trim(),
        isActive: form.isActive,
        sortOrder: Number(form.sortOrder || 0),
      },
      {
        onSuccess: () => {
          toast.success(editing ? 'Courier updated' : 'Courier added')
          setDialogOpen(false)
        },
        onError: (e) => toast.error('Failed to save', { description: e.message }),
      }
    )
  }

  const handleToggle = (c: ShippingCourier) => {
    save.mutate(
      { id: c.id, isActive: !c.isActive },
      {
        onSuccess: () => toast.success(`${c.name} ${c.isActive ? 'disabled' : 'enabled'}`),
        onError: (e) => toast.error('Failed', { description: e.message }),
      }
    )
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    del.mutate(deleteTarget.id, {
      onSuccess: () => { toast.success(`Deleted ${deleteTarget.name}`); setDeleteTarget(null) },
      onError: (e) => toast.error('Failed', { description: e.message }),
    })
  }

  return (
    <div className="space-y-4">
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="p-4 flex items-start gap-3">
          <div className="size-10 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <Truck className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="font-medium">Manage your shipping couriers</div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Add couriers (TCS, Leopards, CallCourier, etc.), set their tracking URL pattern, rates,
              and free-shipping thresholds. Tracking URLs use <code className="bg-muted px-1 rounded">{'{{tracking}}'}</code> as the placeholder.
            </p>
          </div>
          <Button onClick={openCreate} className="shrink-0 ml-auto">
            <Plus className="size-4" />
            Add Courier
          </Button>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}
        </div>
      ) : !couriers || couriers.length === 0 ? (
        <Card className="py-0">
          <CardContent className="p-10 flex flex-col items-center justify-center gap-3 text-center">
            <div className="size-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center">
              <Truck className="size-6" />
            </div>
            <div>
              <div className="font-medium">No couriers yet</div>
              <p className="text-sm text-muted-foreground">Add your first shipping courier.</p>
            </div>
            <Button onClick={openCreate}><Plus className="size-4" />Add Courier</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {couriers.slice().sort((a, b) => a.sortOrder - b.sortOrder).map((c) => (
            <Card key={c.id} className="py-0">
              <CardContent className="p-3 flex items-center gap-3">
                <div className="text-muted-foreground/40 hidden sm:block shrink-0">
                  <GripVertical className="size-4" />
                </div>
                <div className="size-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                  <Truck className="size-5 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium">{c.name}</span>
                    {c.code && <code className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">{c.code}</code>}
                    {c.isActive ? (
                      <Badge className="bg-emerald-100 text-emerald-900 border-emerald-200">Active</Badge>
                    ) : (
                      <Badge variant="secondary">Inactive</Badge>
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5">
                    <span>{formatCurrency(c.rateFlat, 'Rs. ')} flat · Free over {formatCurrency(c.rateFreeThreshold, 'Rs. ')}</span>
                    <span>·</span>
                    <span>{c.estimatedDays}</span>
                  </div>
                  {c.trackingUrl && (
                    <a href={c.trackingUrl.replace('{{tracking}}', 'TEST123')} target="_blank" rel="noopener noreferrer"
                       className="text-xs text-primary hover:underline inline-flex items-center gap-1 mt-0.5">
                      Tracking URL pattern <ExternalLink className="size-3" />
                    </a>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Switch checked={c.isActive} onCheckedChange={() => handleToggle(c)} aria-label={`Toggle ${c.name}`} />
                  <Button variant="ghost" size="icon" onClick={() => openEdit(c)} aria-label={`Edit ${c.name}`}>
                    <Pencil className="size-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(c)} aria-label={`Delete ${c.name}`} className="text-destructive hover:text-destructive">
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Courier' : 'Add Courier'}</DialogTitle>
            <DialogDescription>Configure the courier, tracking URL, and rates.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="c-name">Name *</Label>
              <Input id="c-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: editing ? form.slug : e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-') })} placeholder="TCS" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-slug">Slug *</Label>
              <Input id="c-slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="tcs" disabled={!!editing} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-code">Short code</Label>
              <Input id="c-code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="TCS" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-days">Estimated days</Label>
              <Input id="c-days" value={form.estimatedDays} onChange={(e) => setForm({ ...form, estimatedDays: e.target.value })} placeholder="2-4 days" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-rate">Flat rate (Rs.)</Label>
              <Input id="c-rate" type="number" min="0" value={form.rateFlat} onChange={(e) => setForm({ ...form, rateFlat: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-free">Free shipping threshold (Rs.)</Label>
              <Input id="c-free" type="number" min="0" value={form.rateFreeThreshold} onChange={(e) => setForm({ ...form, rateFreeThreshold: e.target.value })} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="c-tracking">Tracking URL pattern</Label>
              <Input id="c-tracking" value={form.trackingUrl} onChange={(e) => setForm({ ...form, trackingUrl: e.target.value })} placeholder="https://www.tcs.com.pk/Tracking?{{tracking}}" />
              <p className="text-xs text-muted-foreground">Use <code>{'{{tracking}}'}</code> where the tracking number goes.</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="c-order">Sort order</Label>
              <Input id="c-order" type="number" min="0" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
            </div>
            <label className="flex items-center gap-2 cursor-pointer sm:col-span-2 pt-1">
              <Switch checked={form.isActive} onCheckedChange={(v) => setForm({ ...form, isActive: v })} />
              <span className="text-sm">Active (available for orders)</span>
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save Courier'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete courier?</AlertDialogTitle>
            <AlertDialogDescription>This will remove <strong>{deleteTarget?.name}</strong> from your couriers list.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-white hover:bg-destructive/90">
              {del.isPending ? 'Deleting…' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
