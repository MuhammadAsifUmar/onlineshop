'use client'

import { useState } from 'react'
import { Store, Loader2, MapPin, Save, Star } from 'lucide-react'
import { toast } from 'sonner'
import { ImageUpload } from './image-upload'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useShop, useSaveShop, useCities } from '@/lib/queries'
import { useAuthStore } from '@/lib/auth-store'

/**
 * MyShopManager — the seller's storefront editor. A shop_admin edits their
 * own shop only (resolved from their auth session). The super admin creates
 * shops in the Shops section instead.
 */
export function MyShopManager() {
  const authShop = useAuthStore((s) => s.shop)
  const slug = authShop?.slug || ''
  const { data: shop, isLoading } = useShop(slug)
  const saveShop = useSaveShop()
  const { data: cities } = useCities(true)

  const [form, setForm] = useState<any | null>(null)
  // Sync form when shop loads
  if (shop && !form) {
    setForm({
      id: shop.id,
      name: shop.name,
      description: shop.description,
      tagline: shop.tagline || '',
      logo: shop.logo,
      banner: shop.banner,
      color: shop.color || '#f59e0b',
      cityId: shop.cityId || '',
      isActive: shop.isActive,
    })
  }

  const set = (k: string, v: any) => setForm((f: any) => (f ? { ...f, [k]: v } : f))

  const handleSave = () => {
    if (!form) return
    if (!form.name.trim() || !form.description.trim()) {
      toast.error('Shop name and description are required')
      return
    }
    saveShop.mutate(form, {
      onSuccess: () => toast.success('Your shop is updated'),
      onError: (e) => toast.error('Failed to save', { description: e.message }),
    })
  }

  if (isLoading || !authShop) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (!shop) {
    return (
      <Card className="py-0">
        <CardContent className="p-10 flex flex-col items-center gap-3 text-center">
          <Store className="size-10 text-muted-foreground" />
          <div>
            <div className="font-medium">No shop linked to your account</div>
            <p className="text-sm text-muted-foreground">
              Contact the platform owner — your seller account isn't linked to a shop yet.
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {/* Preview banner */}
      <Card className="overflow-hidden py-0">
        <div className="relative h-32 bg-gradient-to-r" style={{ background: form?.color || shop.color }}>
          <div className="absolute inset-0 bg-black/10" />
          <div className="absolute -bottom-6 left-6 flex items-end gap-3">
            <div className="size-16 rounded-xl overflow-hidden border-2 border-background bg-background shadow">
              {form?.logo ? (
                <img src={form.logo} alt={shop.name} className="h-full w-full object-cover" />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-muted-foreground">
                  <Store className="size-6" />
                </div>
              )}
            </div>
            <div className="pb-1">
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-background drop-shadow">{form?.name || shop.name}</span>
                {shop.featured && (
                  <Badge className="bg-amber-400/90 text-amber-950 border-0">
                    <Star className="size-3 mr-1 fill-amber-950" /> Featured
                  </Badge>
                )}
              </div>
              <div className="text-xs text-background/90 drop-shadow">{form?.tagline || shop.tagline}</div>
            </div>
          </div>
        </div>
        <div className="h-8" />
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Store className="size-4 text-primary" /> Store details
          </CardTitle>
          <CardDescription>
            These appear on your public storefront page. You can change anything here anytime.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="myshop-name">Shop name</Label>
              <Input id="myshop-name" value={form?.name ?? ''} onChange={(e) => set('name', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="myshop-tagline">Tagline</Label>
              <Input id="myshop-tagline" value={form?.tagline ?? ''} onChange={(e) => set('tagline', e.target.value)} placeholder="Pure, natural, local" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="myshop-desc">Description</Label>
            <Textarea id="myshop-desc" value={form?.description ?? ''} onChange={(e) => set('description', e.target.value)} rows={3} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <ImageUpload
              label="Logo"
              value={form?.logo ?? ''}
              onChange={(url) => set('logo', url)}
              size="md"
              hint="Square image, max 10 MB."
            />
            <ImageUpload
              label="Banner"
              value={form?.banner ?? ''}
              onChange={(url) => set('banner', url)}
              size="md"
              hint="Wide image, max 10 MB."
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="myshop-color">Accent color</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form?.color ?? '#f59e0b'}
                  onChange={(e) => set('color', e.target.value)}
                  className="size-9 rounded-md border bg-transparent cursor-pointer shrink-0"
                  aria-label="Pick accent color"
                />
                <Input id="myshop-color" value={form?.color ?? ''} onChange={(e) => set('color', e.target.value)} />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>City (powers "near you")</Label>
              <Select value={form?.cityId ?? ''} onValueChange={(v) => set('cityId', v)}>
                <SelectTrigger><SelectValue placeholder="Select your city" /></SelectTrigger>
                <SelectContent className="max-h-72">
                  {(cities ?? []).map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      <MapPin className="size-3.5 mr-1 inline" /> {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer pt-1">
            <Switch checked={!!form?.isActive} onCheckedChange={(v) => set('isActive', v)} />
            <span className="text-sm">Shop is live (visible to customers)</span>
          </label>

          <div className="flex justify-end border-t pt-4">
            <Button onClick={handleSave} disabled={saveShop.isPending || !form}>
              {saveShop.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              Save changes
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
