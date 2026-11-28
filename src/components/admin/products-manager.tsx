'use client'

import { useState } from 'react'
import { Plus, Pencil, Trash2, Search, Package, Star, Layers } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ImageUpload } from './image-upload'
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
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table'
import { useProducts, useShops, useSaveProduct, useDeleteProduct, useBrands, useCities } from '@/lib/queries'
import { formatCurrency } from '@/lib/api'
import type { Product } from '@/lib/types'

type TierForm = { qty: string; price: string }

type FormState = {
  id?: string
  name: string
  description: string
  price: string
  compareAtPrice: string
  image: string
  videoUrl: string
  images: string // comma-separated for the textarea, converted to/from array
  stock: string
  category: string
  tags: string
  rating: string
  shopId: string
  brandId: string
  cityId: string
  freeShipping: boolean
  isActive: boolean
  featured: boolean
  pinned: boolean
  blocked: boolean
  seoTitle: string
  seoDescription: string
  priceBreaks: TierForm[]
}

const EMPTY_FORM: FormState = {
  name: '',
  description: '',
  price: '',
  compareAtPrice: '',
  image: '',
  videoUrl: '',
  images: '',
  stock: '0',
  category: '',
  tags: '',
  rating: '4.5',
  shopId: '',
  brandId: '',
  cityId: '',
  freeShipping: false,
  isActive: true,
  featured: false,
  pinned: false,
  blocked: false,
  seoTitle: '',
  seoDescription: '',
  priceBreaks: [],
}

export function ProductsManager() {
  const [search, setSearch] = useState('')
  const [shopFilter, setShopFilter] = useState<string>('all')
  const [sort, setSort] = useState<string>('newest')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null)

  const { data: shops } = useShops()
  const { data: brands } = useBrands(true)
  const { data: cities } = useCities(true)
  const { data: products, isLoading } = useProducts({
    active: 'all',
    shopId: shopFilter !== 'all' ? shopFilter : undefined,
    search: search.trim() || undefined,
    sort,
    limit: 200,
  })
  const saveProduct = useSaveProduct()
  const deleteProduct = useDeleteProduct()

  const openCreate = () => {
    setEditing(null)
    setForm({ ...EMPTY_FORM, shopId: shops?.[0]?.id ?? '' })
    setDialogOpen(true)
  }

  const openEdit = (p: Product) => {
    setEditing(p)
    setForm({
      id: p.id,
      name: p.name,
      description: p.description,
      price: String(p.price ?? ''),
      compareAtPrice: p.compareAtPrice != null ? String(p.compareAtPrice) : '',
      image: p.image,
      videoUrl: (p as any).videoUrl || '',
      images: Array.isArray((p as any).images) ? (p as any).images.join('\n') : '',
      stock: String(p.stock ?? 0),
      category: p.category ?? '',
      tags: Array.isArray(p.tags) ? p.tags.join(', ') : '',
      rating: String(p.rating ?? 4.5),
      shopId: p.shopId,
      brandId: p.brandId ?? '',
      cityId: p.cityId ?? '',
      freeShipping: !!p.freeShipping,
      isActive: p.isActive,
      featured: p.featured,
      pinned: !!(p as any).pinned,
      blocked: !!(p as any).blocked,
      seoTitle: p.seoTitle ?? '',
      seoDescription: p.seoDescription ?? '',
      priceBreaks: (p.priceBreaks ?? []).map((b) => ({ qty: String(b.qty), price: String(b.price) })),
    })
    setDialogOpen(true)
  }

  const handleSave = () => {
    if (!form.name.trim()) return toast.error('Product name is required')
    if (!form.description.trim()) return toast.error('Description is required')
    if (form.price === '' || isNaN(Number(form.price)))
      return toast.error('A valid price is required')
    if (!form.shopId) return toast.error('Please choose a shop')

    // Bulk tiers: qty must be ≥ 2 and price must be positive & below base price
    const tiers = form.priceBreaks
      .map((t) => ({ qty: Number(t.qty), price: Number(t.price) }))
      .filter((t) => Number.isFinite(t.qty) && Number.isFinite(t.price))
    for (const t of tiers) {
      if (t.qty < 2) return toast.error('Bulk tier quantity must be at least 2')
      if (t.price <= 0) return toast.error('Bulk tier price must be positive')
      if (t.price >= Number(form.price))
        return toast.error('Bulk tier prices must be lower than the base price')
    }
    const sortedTiers = tiers.sort((a, b) => a.qty - b.qty)

    const payload = {
      id: form.id,
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      compareAtPrice: form.compareAtPrice
        ? Number(form.compareAtPrice)
        : null,
      image: form.image.trim(),
      videoUrl: form.videoUrl.trim() || null,
      // images textarea: one URL per line → array (max 8)
      images: form.images.split('\n').map((u) => u.trim()).filter(Boolean).slice(0, 8),
      stock: Number(form.stock || 0),
      category: form.category.trim() || null,
      tags: form.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      rating: Number(form.rating || 4.5),
      shopId: form.shopId,
      brandId: form.brandId || null,
      cityId: form.cityId || null,
      freeShipping: form.freeShipping,
      isActive: form.isActive,
      featured: form.featured,
      pinned: form.pinned,
      blocked: form.blocked,
      seoTitle: form.seoTitle.trim() || null,
      seoDescription: form.seoDescription.trim() || null,
      priceBreaks: sortedTiers,
    }

    saveProduct.mutate(payload, {
      onSuccess: () => {
        toast.success(editing ? 'Product updated' : 'Product created')
        setDialogOpen(false)
      },
      onError: (e) => toast.error('Failed to save product', { description: e.message }),
    })
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    deleteProduct.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success(`Deleted “${deleteTarget.name}”`)
        setDeleteTarget(null)
      },
      onError: (e) => toast.error('Failed to delete product', { description: e.message }),
    })
  }

  const shopName = (id: string) =>
    shops?.find((s) => s.id === id)?.name ?? '—'
  const shopColor = (id: string) =>
    shops?.find((s) => s.id === id)?.color || 'var(--primary)'

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search products…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              aria-label="Search products"
            />
          </div>
          <Select value={shopFilter} onValueChange={setShopFilter}>
            <SelectTrigger className="w-full sm:w-52" aria-label="Filter by shop">
              <SelectValue placeholder="All shops" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All shops</SelectItem>
              {shops?.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-full sm:w-44" aria-label="Sort products">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="price-asc">Price: Low to High</SelectItem>
              <SelectItem value="price-desc">Price: High to Low</SelectItem>
              <SelectItem value="rating">Top Rated</SelectItem>
              <SelectItem value="name">Alphabetical</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={openCreate} className="shrink-0">
          <Plus className="size-4" />
          New Product
        </Button>
      </div>

      <p className="text-sm text-muted-foreground">
        {isLoading
          ? 'Loading…'
          : `${products?.length ?? 0} product${(products?.length ?? 0) === 1 ? '' : 's'}`}
      </p>

      <Card className="py-0 overflow-hidden">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : !products || products.length === 0 ? (
          <div className="p-10 flex flex-col items-center justify-center gap-3 text-center">
            <div className="size-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center">
              <Package className="size-6" />
            </div>
            <div>
              <div className="font-medium">No products found</div>
              <p className="text-sm text-muted-foreground">
                {search || shopFilter !== 'all'
                  ? 'Try adjusting your filters.'
                  : 'Create your first product to get started.'}
              </p>
            </div>
            {!search && shopFilter === 'all' && (
              <Button onClick={openCreate}>
                <Plus className="size-4" />
                Create Product
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead className="hidden md:table-cell">Shop</TableHead>
                  <TableHead className="hidden lg:table-cell">Category</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead className="hidden sm:table-cell">Stock</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="size-10 rounded-md overflow-hidden border bg-muted shrink-0">
                          {p.image && (
                            <img
                              src={p.image}
                              alt={p.name}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium truncate max-w-44 flex items-center gap-1.5">
                            {p.name}
                            {p.featured && (
                              <Star className="size-3.5 fill-amber-400 text-amber-500 shrink-0" />
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground truncate max-w-44">
                            {p.slug}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <span className="inline-flex items-center gap-1.5 text-sm">
                        <span
                          className="size-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: shopColor(p.shopId) }}
                          aria-hidden
                        />
                        {shopName(p.shopId)}
                      </span>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                      {p.category || '—'}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium tabular-nums">
                          {formatCurrency(p.price)}
                        </span>
                        {p.compareAtPrice != null && p.compareAtPrice > p.price && (
                          <span className="text-xs text-muted-foreground line-through tabular-nums">
                            {formatCurrency(p.compareAtPrice)}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">
                      {p.stock > 0 ? (
                        <Badge variant="secondary" className="tabular-nums">
                          {p.stock}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-rose-700 border-rose-200">
                          Out
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {p.isActive ? (
                        <Badge className="bg-emerald-100 text-emerald-900 border-emerald-200">
                          Active
                        </Badge>
                      ) : (
                        <Badge variant="secondary">Hidden</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(p)}
                          aria-label={`Edit ${p.name}`}
                        >
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setDeleteTarget(p)}
                          aria-label={`Delete ${p.name}`}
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
          </div>
        )}
      </Card>

      {/* Create / Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Product' : 'New Product'}</DialogTitle>
            <DialogDescription>
              {editing
                ? 'Update product details.'
                : 'Add a new product to one of your shops.'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="p-name">Name *</Label>
              <Input
                id="p-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Wildflower Raw Honey 500g"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="p-desc">Description *</Label>
              <Textarea
                id="p-desc"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="A short description of the product…"
                rows={3}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-shop">Shop *</Label>
              <Select
                value={form.shopId}
                onValueChange={(v) => setForm({ ...form, shopId: v })}
              >
                <SelectTrigger id="p-shop" className="w-full">
                  <SelectValue placeholder="Choose a shop" />
                </SelectTrigger>
                <SelectContent>
                  {shops?.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-category">Category</Label>
              <Input
                id="p-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="e.g. Raw Honey"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-brand">Brand</Label>
              <Select value={form.brandId || '__none__'} onValueChange={(v) => setForm({ ...form, brandId: v === '__none__' ? '' : v })}>
                <SelectTrigger id="p-brand" className="w-full"><SelectValue placeholder="No brand" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">No brand</SelectItem>
                  {(brands ?? []).map((b) => (
                    <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-city">City (sourcing / "near you")</Label>
              <Select value={form.cityId || '__none__'} onValueChange={(v) => setForm({ ...form, cityId: v === '__none__' ? '' : v })}>
                <SelectTrigger id="p-city" className="w-full"><SelectValue placeholder="Use shop's city" /></SelectTrigger>
                <SelectContent className="max-h-72">
                  <SelectItem value="__none__">Use shop's city</SelectItem>
                  {(cities ?? []).map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <label className="flex items-center gap-2 cursor-pointer sm:col-span-2">
              <Switch checked={form.freeShipping} onCheckedChange={(v) => setForm({ ...form, freeShipping: v })} />
              <span className="text-sm">Free shipping badge (shown on card + filterable)</span>
            </label>

            <div className="space-y-1.5">
              <Label htmlFor="p-price">Price *</Label>
              <Input
                id="p-price"
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="18.50"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-compare">Compare-at price</Label>
              <Input
                id="p-compare"
                type="number"
                min="0"
                step="0.01"
                value={form.compareAtPrice}
                onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })}
                placeholder="24.00"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-stock">Stock</Label>
              <Input
                id="p-stock"
                type="number"
                min="0"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="p-rating">Rating (0–5)</Label>
              <Input
                id="p-rating"
                type="number"
                min="0"
                max="5"
                step="0.1"
                value={form.rating}
                onChange={(e) => setForm({ ...form, rating: e.target.value })}
              />
            </div>

            <div className="sm:col-span-2">
              <ImageUpload
                label="Product image (main)"
                value={form.image}
                onChange={(url) => setForm({ ...form, image: url })}
                size="lg"
                hint="Drag-and-drop or click to upload. JPG, PNG, WebP — max 10 MB."
              />
            </div>

            {/* Product video (YouTube/Vimeo URL or self-hosted) — shown on the storefront detail page */}
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="p-video">Product video URL (optional)</Label>
              <Input
                id="p-video"
                value={form.videoUrl}
                onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
                placeholder="https://youtube.com/watch?v=…  or  /uploads/my-product.mp4"
              />
              <p className="text-xs text-muted-foreground">A demo/unboxing video shown on the product page. Paste a YouTube/Vimeo link or an uploaded video URL.</p>
            </div>

            {/* Image gallery (one URL per line) — thumbnail strip on the product page */}
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="p-images">Image gallery (one URL per line, up to 8)</Label>
              <Textarea
                id="p-images"
                value={form.images}
                onChange={(e) => setForm({ ...form, images: e.target.value })}
                rows={3}
                placeholder="/uploads/img1.jpg&#10;/uploads/img2.jpg&#10;/uploads/img3.jpg"
              />
              <p className="text-xs text-muted-foreground">Extra product photos. The main image above is the thumbnail; these appear as a gallery on the product page.</p>
            </div>

            {/* Platform control (super admin only) — pin to homepage / block from storefront */}
            <div className="sm:col-span-2 flex flex-wrap gap-6 rounded-lg border bg-muted/30 p-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground self-center">Platform control</div>
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch checked={form.featured} onCheckedChange={(v) => setForm({ ...form, featured: v })} />
                <span className="text-sm">Featured (seller can set)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch checked={form.pinned} onCheckedChange={(v) => setForm({ ...form, pinned: v })} />
                <span className="text-sm">Pin to homepage (super admin)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch checked={form.blocked} onCheckedChange={(v) => setForm({ ...form, blocked: v })} />
                <span className="text-sm text-rose-600">Block from storefront (super admin)</span>
              </label>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="p-tags">Tags (comma separated)</Label>
              <Input
                id="p-tags"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                placeholder="bestseller, organic, raw"
              />
            </div>

            {/* Bulk tier pricing (Alibaba-style) */}
            <div className="space-y-2 sm:col-span-2 rounded-lg border p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="size-4 text-primary" />
                  <Label className="text-sm">Bulk pricing tiers</Label>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setForm({
                      ...form,
                      priceBreaks: [
                        ...form.priceBreaks,
                        { qty: '', price: '' },
                      ],
                    })}
                  >
                  <Plus className="size-3.5" />
                  Add tier
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                e.g. buy 3+ → Rs. 850 each. The cart applies the best tier automatically.
                Tiers must be cheaper than the base price.
              </p>
              {form.priceBreaks.length > 0 && (
                <div className="space-y-2">
                  {form.priceBreaks.map((tier, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="flex-1">
                        <Label htmlFor={`tier-qty-${i}`} className="sr-only">
                          Tier {i + 1} minimum quantity
                        </Label>
                        <div className="relative">
                          <Input
                            id={`tier-qty-${i}`}
                            type="number"
                            min="2"
                            placeholder="Qty (e.g. 3)"
                            value={tier.qty}
                            onChange={(e) => {
                              const next = [...form.priceBreaks]
                              next[i] = { ...next[i], qty: e.target.value }
                              setForm({ ...form, priceBreaks: next })
                            }}
                          />
                          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">
                            + pcs
                          </span>
                        </div>
                      </div>
                      <div className="flex-1">
                        <Label htmlFor={`tier-price-${i}`} className="sr-only">
                          Tier {i + 1} unit price
                        </Label>
                        <Input
                          id={`tier-price-${i}`}
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="Unit price"
                          value={tier.price}
                          onChange={(e) => {
                            const next = [...form.priceBreaks]
                            next[i] = { ...next[i], price: e.target.value }
                            setForm({ ...form, priceBreaks: next })
                          }}
                        />
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
                        onClick={() =>
                          setForm({
                            ...form,
                            priceBreaks: form.priceBreaks.filter((_, j) => j !== i),
                          })
                        }
                        aria-label={`Remove tier ${i + 1}`}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* SEO fields */}
            <div className="space-y-1.5 sm:col-span-2 rounded-lg border bg-muted/20 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                SEO (optional — improves Google ranking)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="p-seo-title" className="text-sm">SEO title</Label>
                  <Input
                    id="p-seo-title"
                    value={form.seoTitle}
                    onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                    placeholder={`${form.name || 'Product'} — Asif's Brothers Store`}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-seo-desc" className="text-sm">SEO description</Label>
                  <Input
                    id="p-seo-desc"
                    value={form.seoDescription}
                    onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
                    placeholder="One-line summary for Google search results"
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Leave blank to auto-generate from product name + description.
              </p>
            </div>

            <div className="flex items-center gap-6 pt-1 sm:col-span-2">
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
            <Button onClick={handleSave} disabled={saveProduct.isPending}>
              {saveProduct.isPending ? 'Saving…' : 'Save Product'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete product?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete <strong>{deleteTarget?.name}</strong>. This
              action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleteProduct.isPending ? 'Deleting…' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
