'use client'

import { useState } from 'react'
import { Plus, Pencil, Trash2, Ticket, Percent, DollarSign, Clock, TrendingUp } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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
import { useDiscounts, useSaveDiscount, useDeleteDiscount } from '@/lib/queries'
import { formatCurrency, formatShortDate } from '@/lib/api'
import type { Discount } from '@/lib/types'

type FormState = {
  id?: string
  code: string
  description: string
  type: 'percent' | 'flat'
  value: string
  minOrder: string
  maxDiscount: string
  usageLimit: string
  perCustomerLimit: string
  startsAt: string
  endsAt: string
  isActive: boolean
}

const EMPTY_FORM: FormState = {
  code: '',
  description: '',
  type: 'percent',
  value: '10',
  minOrder: '0',
  maxDiscount: '',
  usageLimit: '',
  perCustomerLimit: '1',
  startsAt: '',
  endsAt: '',
  isActive: true,
}

export function DiscountManager() {
  const { data: discounts, isLoading } = useDiscounts()
  const save = useSaveDiscount()
  const del = useDeleteDiscount()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Discount | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [deleteTarget, setDeleteTarget] = useState<Discount | null>(null)

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setDialogOpen(true)
  }

  const openEdit = (d: Discount) => {
    setEditing(d)
    setForm({
      id: d.id,
      code: d.code,
      description: d.description,
      type: d.type as 'percent' | 'flat',
      value: String(d.value),
      minOrder: String(d.minOrder),
      maxDiscount: d.maxDiscount != null ? String(d.maxDiscount) : '',
      usageLimit: d.usageLimit != null ? String(d.usageLimit) : '',
      perCustomerLimit: String(d.perCustomerLimit),
      startsAt: d.startsAt ? d.startsAt.slice(0, 10) : '',
      endsAt: d.endsAt ? d.endsAt.slice(0, 10) : '',
      isActive: d.isActive,
    })
    setDialogOpen(true)
  }

  const handleSave = () => {
    if (!form.code.trim()) return toast.error('Code is required')
    save.mutate(
      {
        id: form.id,
        code: form.code.trim().toUpperCase(),
        description: form.description.trim(),
        type: form.type,
        value: Number(form.value || 0),
        minOrder: Number(form.minOrder || 0),
        maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : null,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
        perCustomerLimit: Number(form.perCustomerLimit || 1),
        startsAt: form.startsAt || null,
        endsAt: form.endsAt || null,
        isActive: form.isActive,
      },
      {
        onSuccess: () => {
          toast.success(editing ? 'Discount updated' : 'Discount created')
          setDialogOpen(false)
        },
        onError: (e) => toast.error('Failed to save', { description: e.message }),
      }
    )
  }

  const handleToggle = (d: Discount) => {
    save.mutate(
      { id: d.id, isActive: !d.isActive },
      {
        onSuccess: () => toast.success(`${d.code} ${d.isActive ? 'disabled' : 'enabled'}`),
        onError: (e) => toast.error('Failed', { description: e.message }),
      }
    )
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    del.mutate(deleteTarget.id, {
      onSuccess: () => { toast.success(`Deleted ${deleteTarget.code}`); setDeleteTarget(null) },
      onError: (e) => toast.error('Failed', { description: e.message }),
    })
  }

  const isExpired = (d: Discount) => d.endsAt && new Date(d.endsAt) < new Date()

  return (
    <div className="space-y-4">
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="p-4 flex items-start gap-3">
          <div className="size-10 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <Ticket className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="font-medium">Manage discount codes</div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Create coupon codes for customers to apply at checkout. Support percent or flat-amount
              discounts, minimum order requirements, usage limits, and expiry dates.
            </p>
          </div>
          <Button onClick={openCreate} className="shrink-0 ml-auto">
            <Plus className="size-4" />
            Add Discount
          </Button>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-lg" />)}
        </div>
      ) : !discounts || discounts.length === 0 ? (
        <Card className="py-0">
          <CardContent className="p-10 flex flex-col items-center justify-center gap-3 text-center">
            <div className="size-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center">
              <Ticket className="size-6" />
            </div>
            <div>
              <div className="font-medium">No discount codes yet</div>
              <p className="text-sm text-muted-foreground">Create your first coupon code.</p>
            </div>
            <Button onClick={openCreate}><Plus className="size-4" />Add Discount</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {discounts.map((d) => {
            const expired = isExpired(d)
            return (
              <Card key={d.id} className="py-0">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="size-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                      {d.type === 'percent' ? <Percent className="size-5 text-primary" /> : <DollarSign className="size-5 text-primary" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <code className="font-mono font-bold text-base bg-primary/10 text-primary px-2 py-0.5 rounded">{d.code}</code>
                        {d.isActive && !expired ? (
                          <Badge className="bg-emerald-100 text-emerald-900 border-emerald-200">Active</Badge>
                        ) : expired ? (
                          <Badge className="bg-rose-100 text-rose-900 border-rose-200">Expired</Badge>
                        ) : (
                          <Badge variant="secondary">Inactive</Badge>
                        )}
                      </div>
                      {d.description && <p className="text-sm text-muted-foreground mt-1">{d.description}</p>}
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground mt-2">
                        <span className="flex items-center gap-1">
                          <TrendingUp className="size-3" />
                          {d.type === 'percent' ? `${d.value}% off` : `${formatCurrency(d.value, 'Rs. ')} off`}
                        </span>
                        {d.minOrder > 0 && <span>Min: {formatCurrency(d.minOrder, 'Rs. ')}</span>}
                        {d.maxDiscount && <span>Max: {formatCurrency(d.maxDiscount, 'Rs. ')}</span>}
                        {d.usageLimit && <span>{d.usedCount}/{d.usageLimit} used</span>}
                        {d.endsAt && (
                          <span className="flex items-center gap-1">
                            <Clock className="size-3" />
                            Until {formatShortDate(d.endsAt)}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-center gap-1 shrink-0">
                      <Switch checked={d.isActive} onCheckedChange={() => handleToggle(d)} aria-label={`Toggle ${d.code}`} />
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(d)} aria-label={`Edit ${d.code}`}>
                          <Pencil className="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(d)} aria-label={`Delete ${d.code}`} className="text-destructive hover:text-destructive">
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Discount' : 'New Discount'}</DialogTitle>
            <DialogDescription>Configure the coupon code and its rules.</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="d-code">Code *</Label>
              <Input id="d-code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="EID15" disabled={!!editing} className="font-mono" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d-type">Type</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v as 'percent' | 'flat' })}>
                <SelectTrigger id="d-type"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="percent">Percent off (%)</SelectItem>
                  <SelectItem value="flat">Flat amount off (Rs.)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d-value">Value *</Label>
              <Input id="d-value" type="number" min="0" step={form.type === 'percent' ? '1' : '10'} value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
              <p className="text-xs text-muted-foreground">{form.type === 'percent' ? 'e.g. 10 = 10% off' : 'e.g. 200 = Rs. 200 off'}</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d-min">Minimum order (Rs.)</Label>
              <Input id="d-min" type="number" min="0" value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d-max">Max discount (Rs., percent only)</Label>
              <Input id="d-max" type="number" min="0" value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })} placeholder="No cap" disabled={form.type !== 'percent'} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d-usage">Total usage limit</Label>
              <Input id="d-usage" type="number" min="0" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} placeholder="Unlimited" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d-per">Per-customer limit</Label>
              <Input id="d-per" type="number" min="1" value={form.perCustomerLimit} onChange={(e) => setForm({ ...form, perCustomerLimit: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d-start">Starts at</Label>
              <Input id="d-start" type="date" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d-end">Ends at</Label>
              <Input id="d-end" type="date" value={form.endsAt} onChange={(e) => setForm({ ...form, endsAt: e.target.value })} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="d-desc">Description (admin note)</Label>
              <Textarea id="d-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} placeholder="e.g. Eid special — 15% off" />
            </div>
            <label className="flex items-center gap-2 cursor-pointer sm:col-span-2">
              <Switch checked={form.isActive} onCheckedChange={(v) => setForm({ ...form, isActive: v })} />
              <span className="text-sm">Active (customers can apply this code)</span>
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save Discount'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete discount?</AlertDialogTitle>
            <AlertDialogDescription>This will remove coupon code <strong>{deleteTarget?.code}</strong>.</AlertDialogDescription>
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
