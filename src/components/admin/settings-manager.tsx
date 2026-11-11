'use client'

import { useState } from 'react'
import { Save, Store, Megaphone, Truck, MapPin, Share2, RotateCcw, Check } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { useSettings, useSaveSettings } from '@/lib/queries'
import type { SettingsMap } from '@/lib/types'

export function SettingsManager() {
  const { data: settings, isLoading } = useSettings()
  const save = useSaveSettings()
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [touched, setTouched] = useState(false)

  // Read a field: prefer the user's draft, fall back to loaded settings, then default.
  const val = (key: string, fallback = '') =>
    key in draft ? draft[key] : settings?.[key] ?? fallback

  const setField = (key: string, v: string) => {
    setTouched(true)
    setDraft((d) => ({ ...d, [key]: v }))
  }

  const setBool = (key: string, v: boolean) => setField(key, v ? 'true' : 'false')

  const handleSave = () => {
    // Merge loaded settings with the draft so we don't lose untouched keys.
    const payload: SettingsMap = { ...(settings ?? {}), ...draft }
    save.mutate(payload, {
      onSuccess: () => {
        toast.success('Settings saved')
        setTouched(false)
        setDraft({})
      },
      onError: (e) => toast.error('Failed to save settings', { description: e.message }),
    })
  }

  const handleReset = () => {
    setDraft({})
    setTouched(false)
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-40 w-full rounded-lg" />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Sticky save bar */}
      <div className="sticky top-16 z-10 -mx-4 px-4 md:mx-0 md:px-0">
        <div className="flex items-center justify-between gap-3 rounded-lg border bg-card/95 backdrop-blur p-3 shadow-sm">
          <p className="text-sm text-muted-foreground">
            {touched ? (
              <span className="flex items-center gap-1.5 text-amber-700">
                <span className="size-2 rounded-full bg-amber-500" />
                You have unsaved changes
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                <Check className="size-4 text-emerald-600" />
                All changes saved
              </span>
            )}
          </p>
          <div className="flex items-center gap-2">
            {touched && (
              <Button variant="ghost" size="sm" onClick={handleReset} disabled={save.isPending}>
                <RotateCcw className="size-4" />
                Discard
              </Button>
            )}
            <Button size="sm" onClick={handleSave} disabled={!touched || save.isPending}>
              <Save className="size-4" />
              {save.isPending ? 'Saving…' : 'Save changes'}
            </Button>
          </div>
        </div>
      </div>

      {/* Store identity */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Store className="size-4" /> Store identity
          </CardTitle>
          <CardDescription>Your marketplace name, tagline, and currency.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="s-storeName">Store name</Label>
            <Input
              id="s-storeName"
              value={val('storeName', "Asif's Brothers Store")}
              onChange={(e) => setField('storeName', e.target.value)}
              placeholder="Asif's Brothers Store"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-storeTagline">Store tagline</Label>
            <Input
              id="s-storeTagline"
              value={val('storeTagline', 'Authentic KPK, delivered nationwide.')}
              onChange={(e) => setField('storeTagline', e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-currency">Currency symbol</Label>
            <Input
              id="s-currency"
              value={val('currency', '$')}
              onChange={(e) => setField('currency', e.target.value)}
              placeholder="$"
              className="max-w-24"
            />
            <p className="text-xs text-muted-foreground">
              Single symbol used across the storefront ($, €, £, ¥…).
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-primaryColor">Primary color</Label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={val('primaryColor', '#d97706')}
                onChange={(e) => setField('primaryColor', e.target.value)}
                className="size-9 rounded-md border bg-transparent cursor-pointer shrink-0"
                aria-label="Pick primary color"
              />
              <Input
                id="s-primaryColor"
                value={val('primaryColor', '#d97706')}
                onChange={(e) => setField('primaryColor', e.target.value)}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Applied to buttons & accents on the storefront.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Announcement bar */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Megaphone className="size-4" /> Announcement bar
          </CardTitle>
          <CardDescription>A promo strip shown at the very top of the storefront.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
            <div className="min-w-0">
              <div className="text-sm font-medium">Show announcement bar</div>
              <p className="text-xs text-muted-foreground">
                Toggle visibility without losing your message.
              </p>
            </div>
            <Switch
              checked={val('announcementActive') === 'true'}
              onCheckedChange={(v) => setBool('announcementActive', v)}
              aria-label="Toggle announcement bar"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-announcement">Announcement message</Label>
            <Input
              id="s-announcement"
              value={val('announcement', '')}
              onChange={(e) => setField('announcement', e.target.value)}
              placeholder="Free shipping on orders over $50 — across all our shops."
            />
          </div>
        </CardContent>
      </Card>

      {/* Shipping */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Truck className="size-4" /> Shipping
          </CardTitle>
          <CardDescription>Flat rate and free-shipping threshold used at checkout.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="s-flat">Flat shipping rate</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                {val('currency', '$')}
              </span>
              <Input
                id="s-flat"
                type="number"
                min="0"
                step="0.01"
                value={val('shippingFlatRate', '5.99')}
                onChange={(e) => setField('shippingFlatRate', e.target.value)}
                className="pl-7"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-free">Free shipping threshold</Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                {val('currency', '$')}
              </span>
              <Input
                id="s-free"
                type="number"
                min="0"
                step="0.01"
                value={val('shippingFreeThreshold', '50')}
                onChange={(e) => setField('shippingFreeThreshold', e.target.value)}
                className="pl-7"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Orders at or above this subtotal ship free.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Footer */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MapPin className="size-4" /> Footer & contact
          </CardTitle>
          <CardDescription>Shown in the storefront footer.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="s-about">About blurb</Label>
            <Textarea
              id="s-about"
              value={val('footerAbout', '')}
              onChange={(e) => setField('footerAbout', e.target.value)}
              rows={3}
              placeholder="Asif's Brothers Store brings the finest of KPK to your doorstep…"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-email">Contact email</Label>
            <Input
              id="s-email"
              type="email"
              value={val('footerEmail', '')}
              onChange={(e) => setField('footerEmail', e.target.value)}
              placeholder="hello@mallmart.shop"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-phone">Contact phone</Label>
            <Input
              id="s-phone"
              value={val('footerPhone', '')}
              onChange={(e) => setField('footerPhone', e.target.value)}
              placeholder="+1 (555) 010-2024"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="s-address">Address</Label>
            <Input
              id="s-address"
              value={val('footerAddress', '')}
              onChange={(e) => setField('footerAddress', e.target.value)}
              placeholder="128 Market Lane, Portland, OR"
            />
          </div>
        </CardContent>
      </Card>

      {/* Social */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Share2 className="size-4" /> Social links
          </CardTitle>
          <CardDescription>Leave blank to hide an icon from the footer.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="s-twitter">Twitter</Label>
            <Input
              id="s-twitter"
              value={val('socialTwitter', '')}
              onChange={(e) => setField('socialTwitter', e.target.value)}
              placeholder="https://twitter.com/yourshop"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-instagram">Instagram</Label>
            <Input
              id="s-instagram"
              value={val('socialInstagram', '')}
              onChange={(e) => setField('socialInstagram', e.target.value)}
              placeholder="https://instagram.com/yourshop"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-facebook">Facebook</Label>
            <Input
              id="s-facebook"
              value={val('socialFacebook', '')}
              onChange={(e) => setField('socialFacebook', e.target.value)}
              placeholder="https://facebook.com/yourshop"
            />
          </div>
        </CardContent>
      </Card>

      {/* Bottom save (mirrors the sticky bar for long pages) */}
      <div className="flex justify-end gap-2 pb-2">
        {touched && (
          <Button variant="ghost" onClick={handleReset} disabled={save.isPending}>
            <RotateCcw className="size-4" />
            Discard changes
          </Button>
        )}
        <Button onClick={handleSave} disabled={!touched || save.isPending}>
          <Save className="size-4" />
          {save.isPending ? 'Saving…' : 'Save changes'}
        </Button>
      </div>
    </div>
  )
}
