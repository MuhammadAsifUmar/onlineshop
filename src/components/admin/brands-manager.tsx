'use client'

import { useState } from 'react'
import { Plus, Pencil, Trash2, Building2 } from 'lucide-react'
import { toast } from 'sonner'
import { ImageUpload } from './image-upload'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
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
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table'
import { useBrands, useSaveBrand, useDeleteBrand } from '@/lib/queries'
import type { Brand } from '@/lib/types'

type FormState = {
  id?: string
  name: string
  slug: string
  logo: string
  isActive: boolean
  sortOrder: number
}

const EMPTY: FormState = { name: '', slug: '', logo: '', isActive: true, sortOrder: 0 }

export function BrandsManager() {
  const { data: brands, isLoading } = useBrands()
  const save = useSaveBrand()
  const del = useDeleteBrand()

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<Brand | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY)

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY)
    setOpen(true)
  }
  const openEdit = (b: Brand) => {
    setEditing(b)
    setForm({ id: b.id, name: b.name, slug: b.slug, logo: b.logo || '', isActive: b.isActive, sortOrder: b.sortOrder })
    setOpen(true)
  }

  const handleSave = () => {
    if (!form.name.trim()) {
      toast.error('Brand name is required')
      return
    }
    save.mutate(form, {
      onSuccess: () => {
        toast.success(editing ? 'Brand updated' : 'Brand created')
        setOpen(false)
      },
      onError: (e) => toast.error('Failed', { description: e.message }),
    })
  }

  const handleDelete = (b: Brand) => {
    del.mutate(b.id, {
      onSuccess: () => toast.success(`Brand "${b.name}" deleted`),
      onError: (e) => toast.error('Failed', { description: e.message }),
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {brands ? `${brands.length} brand${brands.length === 1 ? '' : 's'}` : 'Loading…'}
        </p>
        <Button onClick={openCreate}>
          <Plus className="size-4" /> New Brand
        </Button>
      </div>

      <Card className="py-0">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : !brands || brands.length === 0 ? (
          <div className="p-10 flex flex-col items-center gap-3 text-center">
            <div className="size-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center">
              <Building2 className="size-6" />
            </div>
            <div>
              <div className="font-medium">No brands yet</div>
              <p className="text-sm text-muted-foreground">
                Add brands so sellers can tag products and shoppers can filter by brand.
              </p>
            </div>
            <Button onClick={openCreate}><Plus className="size-4" /> Create Brand</Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Brand</TableHead>
                <TableHead className="hidden sm:table-cell">Products</TableHead>
                <TableHead className="hidden md:table-cell">Slug</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {brands.map((b) => (
                <TableRow key={b.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="size-9 rounded-md overflow-hidden border bg-muted flex items-center justify-center shrink-0">
                        {b.logo ? <img src={b.logo} alt={b.name} className="h-full w-full object-cover" /> : <Building2 className="size-4 text-muted-foreground" />}
                      </div>
                      <span className="font-medium">{b.name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell"><Badge variant="secondary">{b.productCount ?? 0}</Badge></TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground text-xs font-mono">{b.slug}</TableCell>
                  <TableCell>
                    {b.isActive ? <Badge className="bg-emerald-100 text-emerald-900 border-emerald-200">Active</Badge> : <Badge variant="secondary">Hidden</Badge>}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(b)} aria-label={`Edit ${b.name}`}><Pencil className="size-4" /></Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(b)} aria-label={`Delete ${b.name}`} className="text-destructive hover:text-destructive"><Trash2 className="size-4" /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Brand' : 'New Brand'}</DialogTitle>
            <DialogDescription>{editing ? 'Update brand details.' : 'Create a brand for product tagging and filtering.'}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="brand-name">Name</Label>
              <Input id="brand-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="National Foods" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="brand-slug">Slug (optional)</Label>
              <Input id="brand-slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto-generated from name" />
            </div>
            <ImageUpload label="Logo (optional)" value={form.logo} onChange={(url) => setForm({ ...form, logo: url })} size="sm" />
            <label className="flex items-center gap-2 cursor-pointer">
              <Switch checked={form.isActive} onCheckedChange={(v) => setForm({ ...form, isActive: v })} />
              <span className="text-sm">Active</span>
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
