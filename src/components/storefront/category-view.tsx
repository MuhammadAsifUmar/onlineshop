'use client'

import { useState } from 'react'
import { Store, ArrowLeft, Search, Package } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Category, Product } from '@/lib/types'
import { ProductCard } from './product-card'

type Props = {
  category: Category
  products: Product[]
  storeName: string
}

const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  honey: 'Pure, lab-tested Sidr, Palosa, Acacia, and Wildflower honey — harvested by KPK beekeepers.',
  'desi-ghee': 'Traditional Bilona cow and buffalo ghee — hand-churned, slow-cooked, pure.',
  'peshawari-chappal': 'Hand-stitched Charsadda chappals — crafted by master cobblers in Prang.',
  'dry-fruits': 'Premium walnuts, chilgoza, almonds, and apricots — fresh from KPK and beyond.',
  'herbal-unani': 'Shilajit, kalonji oil, herbal remedies — natural wellness from KPK.',
  'textiles-khaddar': 'Handloom khaddar fabric and wool shawls — winter essentials.',
  'gift-hampers': 'Curated gift hampers for Eid, weddings, and special occasions.',
}

export function CategoryView({ category, products, storeName }: Props) {
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState('newest')

  let filtered = products
  if (search.trim()) {
    const q = search.toLowerCase()
    filtered = filtered.filter(
      (p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q)
    )
  }
  filtered = [...filtered].sort((a, b) => {
    if (sort === 'price-asc') return a.price - b.price
    if (sort === 'price-desc') return b.price - a.price
    if (sort === 'rating') return b.rating - a.rating
    if (sort === 'name') return a.name.localeCompare(b.name)
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  })

  const description = CATEGORY_DESCRIPTIONS[category.slug] || 'Authentic KPK products, sourced directly.'

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Announcement bar */}
      <div className="bg-primary text-primary-foreground">
        <div className="mx-auto max-w-7xl px-4 py-2 text-center text-xs font-medium sm:px-6 sm:text-sm">
          Free delivery on orders above Rs. 4,000 — nationwide. COD available.
        </div>
      </div>

      {/* Minimal header */}
      <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <a href="/" className="flex items-center gap-2 text-left">
            <span className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-sm">
              <Store className="size-5" />
            </span>
            <span className="text-lg font-bold tracking-tight">{storeName}</span>
          </a>
          <a href="/" className="text-sm font-medium text-muted-foreground hover:text-foreground">
            ← Back to store
          </a>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-12">
        {/* Breadcrumb */}
        <nav className="text-sm text-muted-foreground mb-4" aria-label="Breadcrumb">
          <a href="/" className="hover:text-foreground hover:underline">Home</a>
          <span className="mx-1.5">/</span>
          <span className="text-foreground font-medium">{category.name}</span>
        </nav>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{category.name}</h1>
        <p className="mt-2 text-base text-muted-foreground max-w-2xl">{description}</p>

        {/* Toolbar */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search in this category…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
              aria-label="Search in this category"
            />
          </div>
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

        <p className="mt-4 text-sm text-muted-foreground">
          {filtered.length} product{filtered.length === 1 ? '' : 's'} in {category.name}
        </p>

        {filtered.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center gap-3 text-center py-16">
            <div className="size-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center">
              <Package className="size-6" />
            </div>
            <div>
              <div className="font-medium">No products in this category yet</div>
              <p className="text-sm text-muted-foreground">Check back soon — we're adding new products regularly.</p>
            </div>
            <Button asChild variant="outline" className="mt-2">
              <a href="/"><ArrowLeft className="size-4" /> Back to store</a>
            </Button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {filtered.map((p) => (
              <ProductCard key={p.id} product={p} currency="Rs. " />
            ))}
          </div>
        )}
      </main>

      <footer className="mt-auto border-t bg-card">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} {storeName}. All rights reserved.
        </div>
      </footer>
    </div>
  )
}
