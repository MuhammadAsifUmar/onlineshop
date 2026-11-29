'use client'

import { useState } from 'react'
import { Plus, Pencil, Trash2, Star, Store as StoreIcon, MessageCircle, BadgeCheck, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import { ImageUpload } from './image-upload'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
import { useShops, useSaveShop, useDeleteShop, useUpdateShopContact, useVerifyShop } from '@/lib/queries'
import type { Shop } from '@/lib/types'

type FormState = {
  id?: string
  name: string
  description: string
  logo: string
  banner: string
  color: string
  tagline: string
  isActive: boolean
  featured: boolean
}

const EMPTY_FORM: FormState = {
  name: '',
  description: '',
  logo: '',
  banner: '',
  color: '#d97706',
  tagline: '',
  isActive: true,
  featured: false,
}

export function ShopsManager() {
  const { data: shops, isLoading } = useShops(true) // admin context → scoped for sellers
  const saveShop = useSaveShop()
  const deleteShop = useDeleteShop()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Shop | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [deleteTarget, setDeleteTarget] = useState<Shop | null>(null)
  const [contactTarget, setContactTarget] = useState<Shop | null>(null)
  const updateShopContact = useUpdateShopContact()
  const verifyShop = useVerifyShop()

  const handleVerify = (shop: Shop, level: string) => {
    verifyShop.mutate(
      { shopId: shop.id, level },
      {
        onSuccess: () => toast.success(level === 'none' ? `Unverified ${shop.name}` : `${shop.name} marked as ${level}`),
        onError: (e: any) => toast.error('Failed', { description: e.message }),
      }
    )
  }

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setDialogOpen(true)
  }

  const openEdit = (shop: Shop) => {
    setEditing(shop)
    setForm({
      id: shop.id,
      name: shop.name,
      description: shop.description,
      logo: shop.logo,
      banner: shop.banner,
      color: shop.color || '#d97706',
      tagline: shop.tagline || '',
      isActive: shop.isActive,
      featured: shop.featured,
    })
    setDialogOpen(true)
  }

  const handleSave = () => {
    if (!form.name.trim()) {
      toast.error('Shop name is required')
      return
    }
    if (!form.description.trim()) {
      toast.error('Description is required')
      return
    }
    saveShop.mutate(form, {
      onSuccess: () => {
        toast.success(editing ? 'Shop updated' : 'Shop created')
        setDialogOpen(false)
      },
      onError: (e) => toast.error('Failed to save shop', { description: e.message }),
    })
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    deleteShop.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success(`Shop "${deleteTarget.name}" deleted`)
        setDeleteTarget(null)
      },
      onError: (e) => toast.error('Failed to delete shop', { description: e.message }),
    })
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm text-muted-foreground">
            {shops ? `${shops.length} shop${shops.length === 1 ? '' : 's'}` : 'Loading…'}
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="size-4" />
          New Shop
        </Button>
      </div>

      <Card className="py-0">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : !shops || shops.length === 0 ? (
          <div className="p-10 flex flex-col items-center justify-center gap-3 text-center">
            <div className="size-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center">
              <StoreIcon className="size-6" />
            </div>
            <div>
              <div className="font-medium">No shops yet</div>
              <p className="text-sm text-muted-foreground">
                Create your first shop to start adding products.
              </p>
            </div>
            <Button onClick={openCreate}>
              <Plus className="size-4" />
              Create Shop
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Shop</TableHead>
                <TableHead className="hidden md:table-cell">Slug</TableHead>
                <TableHead className="hidden sm:table-cell">Products</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Featured</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {shops.map((shop) => (
                <TableRow key={shop.id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div
                        className="size-10 rounded-md overflow-hidden border shrink-0 flex items-center justify-center text-white"
                        style={{ background: shop.color || 'var(--primary)' }}
                      >
                        {shop.logo ? (
                          <img
                            src={shop.logo}
                            alt={shop.name}
                            className="h-full w-full object-cover"
                            loading="lazy"
                          />
                        ) : (
                          <StoreIcon className="size-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium truncate flex items-center gap-1.5">
                          {shop.name}
                          {(shop as any).verificationLevel && (shop as any).verificationLevel !== 'none' && (
                            <BadgeCheck
                              className="size-4 shrink-0"
                              style={{ color: (shop as any).verificationLevel === 'premium' ? '#7c3aed' : (shop as any).verificationLevel === 'verified' ? '#16a34a' : '#0891b2' }}
                              aria-label={`${(shop as any).verificationLevel} verified`}
                            />
                          )}
                        </div>
                        {shop.tagline && (
                          <div className="text-xs text-muted-foreground truncate max-w-48">
                            {shop.tagline}
                          </div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground text-xs font-mono">
                    {shop.slug}
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    <Badge variant="secondary">{shop.productCount ?? 0}</Badge>
                  </TableCell>
                  <TableCell>
                    {shop.isActive ? (
                      <Badge className="bg-emerald-100 text-emerald-900 border-emerald-200">
                        Active
                      </Badge>
                    ) : (
                      <Badge variant="secondary">Inactive</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {shop.featured ? (
                      <Star className="size-4 fill-amber-400 text-amber-500" />
                    ) : (
                      <span className="text-muted-foreground text-xs">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" aria-label={`Verify ${shop.name}`} title="Verification level (trust badge)">
                            <ShieldCheck className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => handleVerify(shop, 'none')}>Unverified</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => handleVerify(shop, 'basic')}>Basic (email + phone)</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => handleVerify(shop, 'verified')}>Verified (documents checked)</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => handleVerify(shop, 'premium')}>Premium (top-tier vetted)</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setContactTarget(shop)}
                        aria-label={`Set contact channel for ${shop.name}`}
                        title="Shop contact channel (WhatsApp/email/phone)"
                      >
                        <MessageCircle className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(shop)}
                        aria-label={`Edit ${shop.name}`}
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTarget(shop)}
                        aria-label={`Delete ${shop.name}`}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      {/* Create / Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Shop' : 'New Shop'}</DialogTitle>
            <DialogDescription>
              {editing
                ? 'Update shop details.'
                : 'Create a new shop for your marketplace.'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="shop-name">Name *</Label>
              <Input
                id="shop-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Honey Shop"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="shop-tagline">Tagline</Label>
              <Input
                id="shop-tagline"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                placeholder="Pure, raw, local honey"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="shop-desc">Description *</Label>
              <Textarea
                id="shop-desc"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="A short description of the shop…"
                rows={3}
              />
            </div>

            <ImageUpload
              label="Logo"
              value={form.logo}
              onChange={(url) => setForm({ ...form, logo: url })}
              size="md"
              hint="Square logo, JPG/PNG/WebP — max 10 MB."
            />

            <ImageUpload
              label="Banner"
              value={form.banner}
              onChange={(url) => setForm({ ...form, banner: url })}
              size="md"
              hint="Wide banner image, JPG/PNG/WebP — max 10 MB."
            />

            <div className="space-y-1.5">
              <Label htmlFor="shop-color">Accent Color</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.color}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                  className="size-9 rounded-md border bg-transparent cursor-pointer shrink-0"
                  aria-label="Pick accent color"
                />
                <Input
                  id="shop-color"
                  value={form.color}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                  placeholder="#d97706"
                />
              </div>
            </div>

            <div className="flex items-end gap-6 pt-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch
                  checked={form.isActive}
                  onCheckedChange={(v) => setForm({ ...form, isActive: v })}
                />
                <span className="text-sm">Active</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch
                  checked={form.featured}
                  onCheckedChange={(v) => setForm({ ...form, featured: v })}
                />
                <span className="text-sm">Featured</span>
              </label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saveShop.isPending}>
              {saveShop.isPending ? 'Saving…' : 'Save Shop'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete shop?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete <strong>{deleteTarget?.name}</strong> and all
              of its products. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleteShop.isPending ? 'Deleting…' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Shop contact channel editor (super admin sets WhatsApp/email/phone per shop) */}
      <ShopContactDialog
        shop={contactTarget}
        onClose={() => setContactTarget(null)}
        update={updateShopContact}
      />
    </div>
  )
}

function ShopContactDialog({
  shop, onClose, update,
}: {
  shop: Shop | null
  onClose: () => void
  update: ReturnType<typeof useUpdateShopContact>
}) {
  // Initialize from the shop prop — the dialog remounts when a new shop is
  // passed (toggles null → shop), so this is always fresh. No effect needed.
  const [whatsapp, setWhatsapp] = useState(() => (shop as any)?.contactWhatsapp || '')
  const [email, setEmail] = useState(() => (shop as any)?.contactEmail || '')
  const [phone, setPhone] = useState(() => (shop as any)?.contactPhone || '')
  const [instructions, setInstructions] = useState(() => (shop as any)?.contactInstructions || '')

  if (!shop) return null
  const handleSave = () => {
    update.mutate(
      { shopId: shop.id, contactWhatsapp: whatsapp, contactEmail: email, contactPhone: phone, contactInstructions: instructions },
      {
        onSuccess: () => { toast.success('Shop contact channel saved'); onClose() },
        onError: (e: any) => toast.error('Failed', { description: e.message }),
      }
    )
  }

  return (
    <Dialog open={!!shop} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Shop contact — {shop.name}</DialogTitle>
          <DialogDescription>
            Set the WhatsApp/email/phone customers see on this shop's storefront page. Leave a field blank to hide it. Used for negotiation + buyer questions.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="sc-wa">WhatsApp number</Label>
            <Input id="sc-wa" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="92XXXXXXXXXX (no +)" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sc-em">Email</Label>
            <Input id="sc-em" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="shop@email.com" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sc-ph">Phone</Label>
            <Input id="sc-ph" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="03XX-XXXXXXX" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sc-in">Instructions (optional)</Label>
            <Input id="sc-in" value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder="e.g. Message us for bulk orders" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={update.isPending}>{update.isPending ? 'Saving…' : 'Save'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
