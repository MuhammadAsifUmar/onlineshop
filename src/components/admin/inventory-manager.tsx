'use client'

import { useState, useMemo } from 'react'
import { Boxes, Search, AlertTriangle, PackageX, TrendingDown, Save, Loader2, Scan } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table'
import { useProducts, useSaveProduct } from '@/lib/queries'
import { ProductScanner } from './product-scanner'
import { formatCurrency } from '@/lib/api'
import type { Product } from '@/lib/types'

const LOW_STOCK_THRESHOLD = 10

export function InventoryManager() {
  const [search, setSearch] = useState('')
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')

  const { data: products, isLoading } = useProducts({ active: 'all', limit: 500 })
  const saveProduct = useSaveProduct()
  const [editingStock, setEditingStock] = useState<Record<string, string>>({})
  const [scanOpen, setScanOpen] = useState(false)

  const categories = useMemo(() => {
    const set = new Set<string>()
    products?.forEach((p) => { if (p.category) set.add(p.category) })
    return [...set].sort()
  }, [products])

  const filtered = useMemo(() => {
    if (!products) return []
    return products.filter((p) => {
      if (search && !p.name.toLowerCase().includes(search.toLowerCase())) return false
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false
      if (stockFilter === 'low' && !(p.stock > 0 && p.stock <= LOW_STOCK_THRESHOLD)) return false
      if (stockFilter === 'out' && p.stock > 0) return false
      return true
    })
  }, [products, search, stockFilter, categoryFilter])

  const stats = useMemo(() => {
    if (!products) return { total: 0, low: 0, out: 0, inStock: 0 }
    const low = products.filter((p) => p.stock > 0 && p.stock <= LOW_STOCK_THRESHOLD).length
    const out = products.filter((p) => p.stock <= 0).length
    return { total: products.length, low, out, inStock: products.length - low - out }
  }, [products])

  const handleStockSave = (product: Product) => {
    const newStock = editingStock[product.id]
    if (newStock === undefined) return
    const num = Number(newStock)
    if (isNaN(num) || num < 0) {
      toast.error('Stock must be a non-negative number')
      return
    }
    saveProduct.mutate(
      { id: product.id, stock: num },
      {
        onSuccess: () => {
          toast.success(`${product.name} stock updated to ${num}`)
          setEditingStock((s) => { const next = { ...s }; delete next[product.id]; return next })
        },
        onError: (e) => toast.error('Failed to update stock', { description: e.message }),
      }
    )
  }

  return (
    <div className="space-y-4">
      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="size-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Boxes className="size-5" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Total products</div>
              <div className="text-xl font-semibold">{stats.total}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="size-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <Boxes className="size-5" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground">In stock</div>
              <div className="text-xl font-semibold">{stats.inStock}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="size-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="size-5" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Low stock (≤{LOW_STOCK_THRESHOLD})</div>
              <div className="text-xl font-semibold">{stats.low}</div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="size-10 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
              <PackageX className="size-5" />
            </div>
            <div>
              <div className="text-xs text-muted-foreground">Out of stock</div>
              <div className="text-xl font-semibold">{stats.out}</div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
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
        <Button variant="outline" size="sm" onClick={() => setScanOpen(true)} className="shrink-0">
          <Scan className="size-4" /> <span className="hidden sm:inline">Scan to count stock</span><span className="sm:hidden">Scan</span>
        </Button>
        <Select value={stockFilter} onValueChange={(v) => setStockFilter(v as any)}>
          <SelectTrigger className="w-full sm:w-44" aria-label="Filter by stock">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All stock levels</SelectItem>
            <SelectItem value="low">Low stock only</SelectItem>
            <SelectItem value="out">Out of stock only</SelectItem>
          </SelectContent>
        </Select>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-full sm:w-48" aria-label="Filter by category">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <p className="text-sm text-muted-foreground">
        {isLoading ? 'Loading…' : `${filtered.length} product${filtered.length === 1 ? '' : 's'}`}
      </p>

      <Card className="py-0 overflow-hidden">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 flex flex-col items-center justify-center gap-3 text-center">
            <div className="size-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center">
              <Boxes className="size-6" />
            </div>
            <div>
              <div className="font-medium">No products match your filters</div>
              <p className="text-sm text-muted-foreground">Try changing the search or filters.</p>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead className="hidden sm:table-cell">Category</TableHead>
                  <TableHead className="hidden md:table-cell">Price</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Update</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((p) => {
                  const isLow = p.stock > 0 && p.stock <= LOW_STOCK_THRESHOLD
                  const isOut = p.stock <= 0
                  const editing = editingStock[p.id] !== undefined
                  return (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="size-10 rounded-md overflow-hidden border bg-muted shrink-0">
                            {p.image && (
                              <img src={p.image} alt={p.name} loading="lazy" className="h-full w-full object-cover" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-medium truncate max-w-48">{p.name}</div>
                            <div className="text-xs text-muted-foreground truncate">{p.slug}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell text-sm text-muted-foreground">
                        {p.category || '—'}
                      </TableCell>
                      <TableCell className="hidden md:table-cell font-medium tabular-nums">
                        {formatCurrency(p.price, 'Rs. ')}
                      </TableCell>
                      <TableCell>
                        {editing ? (
                          <Input
                            type="number"
                            min="0"
                            value={editingStock[p.id]}
                            onChange={(e) => setEditingStock((s) => ({ ...s, [p.id]: e.target.value }))}
                            className="w-20 h-8"
                            autoFocus
                          />
                        ) : (
                          <span className="font-medium tabular-nums">{p.stock}</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {isOut ? (
                          <Badge className="bg-rose-100 text-rose-900 border-rose-200">Out of stock</Badge>
                        ) : isLow ? (
                          <Badge className="bg-amber-100 text-amber-900 border-amber-200">Low</Badge>
                        ) : (
                          <Badge className="bg-emerald-100 text-emerald-900 border-emerald-200">In stock</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {editing ? (
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditingStock((s) => { const n = { ...s }; delete n[p.id]; return n })}
                            >
                              Cancel
                            </Button>
                            <Button size="sm" onClick={() => handleStockSave(p)} disabled={saveProduct.isPending}>
                              {saveProduct.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                              Save
                            </Button>
                          </div>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingStock((s) => ({ ...s, [p.id]: String(p.stock) }))}
                          >
                            <TrendingDown className="size-3.5" />
                            Edit stock
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Card>

      {/* Scanner — camera/manual code → instant stock adjust */}
      <ProductScanner open={scanOpen} onOpenChange={setScanOpen} />
    </div>
  )
}
