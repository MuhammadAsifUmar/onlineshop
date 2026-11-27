'use client'

import { useMemo } from 'react'
import { SlidersHorizontal, Truck, Star, Tag as TagIcon, MapPin, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Slider } from '@/components/ui/slider'
import { Separator } from '@/components/ui/separator'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useBrands, useCities } from '@/lib/queries'
import { useLocationStore } from '@/lib/location-store'

export type FilterState = {
  freeShipping: boolean
  cityId: string
  priceMin: number
  priceMax: number
  brandId: string
  ratingMin: number
  discount: boolean
  inStock: boolean
  tags: string[]
}

export const EMPTY_FILTERS: FilterState = {
  freeShipping: false,
  cityId: '',
  priceMin: 0,
  priceMax: 0,
  brandId: '',
  ratingMin: 0,
  discount: false,
  inStock: false,
  tags: [],
}

export function countActiveFilters(f: FilterState): number {
  let n = 0
  if (f.freeShipping) n++
  if (f.cityId) n++
  if (f.priceMin > 0 || f.priceMax > 0) n++
  if (f.brandId) n++
  if (f.ratingMin > 0) n++
  if (f.discount) n++
  if (f.inStock) n++
  if (f.tags.length) n++
  return n
}

/**
 * ProductFiltersSidebar — the Daraz/Amazon-style filter panel. Controlled
 * component: parent owns the FilterState and applies it to /api/products.
 * Price range is a dual-thumb slider; city powers the area-wise filter; brand,
 * rating, free shipping, on-discount and in-stock are toggles/selects.
 */
export function ProductFiltersSidebar({
  value,
  onChange,
  maxPrice = 10000,
}: {
  value: FilterState
  onChange: (next: FilterState) => void
  maxPrice?: number
}) {
  const { data: brands } = useBrands(true)
  const { data: cities } = useCities(true)
  const setCity = useLocationStore((s) => s.setCity)

  const set = <K extends keyof FilterState>(k: K, v: FilterState[K]) =>
    onChange({ ...value, [k]: v })

  const activeAreas = useMemo(
    () => cities?.find((c) => c.id === value.cityId)?.areas ?? [],
    [cities, value.cityId]
  )

  const priceHi = value.priceMax || maxPrice

  const reset = () => {
    onChange(EMPTY_FILTERS)
    setCity(null, null)
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-semibold">
          <SlidersHorizontal className="size-4 text-primary" /> Filters
        </div>
        <Button variant="ghost" size="sm" onClick={reset} className="h-7 text-xs">
          <X className="size-3.5" /> Reset
        </Button>
      </div>
      <Separator />

      {/* Free shipping */}
      <div className="flex items-center justify-between">
        <Label htmlFor="f-fs" className="flex items-center gap-2 text-sm font-normal cursor-pointer">
          <Truck className="size-4 text-emerald-600" /> Free shipping
        </Label>
        <Switch id="f-fs" checked={value.freeShipping} onCheckedChange={(v) => set('freeShipping', v)} />
      </div>

      {/* On discount */}
      <div className="flex items-center justify-between">
        <Label htmlFor="f-dc" className="flex items-center gap-2 text-sm font-normal cursor-pointer">
          <TagIcon className="size-4 text-rose-600" /> On discount
        </Label>
        <Switch id="f-dc" checked={value.discount} onCheckedChange={(v) => set('discount', v)} />
      </div>

      {/* In stock */}
      <div className="flex items-center justify-between">
        <Label htmlFor="f-is" className="text-sm font-normal cursor-pointer">
          In stock only
        </Label>
        <Switch id="f-is" checked={value.inStock} onCheckedChange={(v) => set('inStock', v)} />
      </div>

      <Separator />

      {/* City / area */}
      <div className="space-y-2">
        <Label className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
          <MapPin className="size-3.5" /> Area
        </Label>
        <Select
          value={value.cityId || '__none__'}
          onValueChange={(v) => {
            const id = v === '__none__' ? '' : v
            set('cityId', id)
            const c = cities?.find((x) => x.id === id)
            setCity(id || null, c?.name ?? null)
          }}
        >
          <SelectTrigger className="w-full"><SelectValue placeholder="All Pakistan" /></SelectTrigger>
          <SelectContent className="max-h-72">
            <SelectItem value="__none__">All Pakistan</SelectItem>
            {(cities ?? []).map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {activeAreas.length > 0 && (
          <p className="text-xs text-muted-foreground">
            {activeAreas.length} area{activeAreas.length === 1 ? '' : 's'} · products in {cities?.find((c) => c.id === value.cityId)?.name} will show
          </p>
        )}
      </div>

      {/* Price range */}
      <div className="space-y-3">
        <Label className="flex items-center justify-between text-xs uppercase tracking-wide text-muted-foreground">
          <span>Price range</span>
          <span className="tabular-nums text-foreground font-medium">
            {value.priceMin > 0 ? `Rs. ${value.priceMin.toLocaleString()}` : 'Rs. 0'}
            {' – '}
            {value.priceMax > 0 ? `Rs. ${value.priceMax.toLocaleString()}` : `${maxPrice.toLocaleString()}+`}
          </span>
        </Label>
        <Slider
          min={0}
          max={maxPrice}
          step={100}
          value={[value.priceMin || 0, priceHi]}
          onValueChange={([lo, hi]) => onChange({ ...value, priceMin: lo, priceMax: hi >= maxPrice ? 0 : hi })}
          className="py-1"
        />
      </div>

      {/* Brand */}
      <div className="space-y-2">
        <Label className="text-xs uppercase tracking-wide text-muted-foreground">Brand</Label>
        <Select value={value.brandId || '__none__'} onValueChange={(v) => set('brandId', v === '__none__' ? '' : v)}>
          <SelectTrigger className="w-full"><SelectValue placeholder="All brands" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="__none__">All brands</SelectItem>
            {(brands ?? []).map((b) => (
              <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Rating */}
      <div className="space-y-2">
        <Label className="text-xs uppercase tracking-wide text-muted-foreground">Minimum rating</Label>
        <Select value={String(value.ratingMin)} onValueChange={(v) => set('ratingMin', Number(v))}>
          <SelectTrigger className="w-full"><SelectValue placeholder="Any rating" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="0">Any rating</SelectItem>
            <SelectItem value="3"><Star className="size-3.5 mr-1 inline fill-amber-400 text-amber-400" />3.0 & up</SelectItem>
            <SelectItem value="4"><Star className="size-3.5 mr-1 inline fill-amber-400 text-amber-400" />4.0 & up</SelectItem>
            <SelectItem value="4.5"><Star className="size-3.5 mr-1 inline fill-amber-400 text-amber-400" />4.5 & up</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
