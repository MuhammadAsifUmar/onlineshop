'use client'

import { useState } from 'react'
import { Save, Store, Megaphone, Truck, MapPin, RotateCcw, Check, MessageCircle, FileText, ImageIcon, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { ImageUpload } from './image-upload'
import { useSettings, useSaveSettings } from '@/lib/queries'
import { toWhatsAppUrl } from '@/lib/settings'
import type { SettingsMap } from '@/lib/types'

/**
 * Normalize whatever the admin types into a working wa.me link — see lib/settings.ts.
 */
export { toWhatsAppUrl }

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

  const whatsappPreview = toWhatsAppUrl(val('socialWhatsapp'))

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
          <CardDescription>
            Name, logo, tagline and currency — shown across the storefront, invoices and this admin panel.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ImageUpload
            label="Store logo"
            value={val('storeLogo')}
            onChange={(url) => setField('storeLogo', url)}
            size="lg"
            hint="Shown in the storefront header & footer, admin panel, and on printed invoices. Square PNG/WebP works best — max 10 MB. Leave empty to use the default icon."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="s-storeName">Store name</Label>
              <Input
                id="s-storeName"
                value={val('storeName', process.env.NEXT_PUBLIC_STORE_NAME || "Marketplace")}
                onChange={(e) => setField('storeName', e.target.value)}
                placeholder={process.env.NEXT_PUBLIC_STORE_NAME || "Marketplace"}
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
                Single symbol used across the storefront ($, €, £, ₨…).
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
                Applied to buttons &amp; accents on the storefront.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* WhatsApp + contact */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MessageCircle className="size-4" /> WhatsApp &amp; contact
          </CardTitle>
          <CardDescription>
            The WhatsApp number powers the floating chat button, order tracking and checkout help links.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="s-whatsapp">WhatsApp number</Label>
            <Input
              id="s-whatsapp"
              value={val('socialWhatsapp')}
              onChange={(e) => setField('socialWhatsapp', e.target.value)}
              placeholder="0300 1234567  or  +92 300 1234567"
              inputMode="tel"
            />
            <p className="text-xs text-muted-foreground">
              Type it however you like — we convert it to a proper wa.me link.{' '}
              {whatsappPreview ? (
                <>
                  Customers will chat via{' '}
                  <a
                    href={whatsappPreview}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-emerald-700 underline underline-offset-2 inline-flex items-center gap-0.5"
                  >
                    {whatsappPreview.replace('https://wa.me/', '+')}
                    <ExternalLink className="size-3" />
                  </a>
                </>
              ) : (
                'Leave empty to hide the floating chat button.'
              )}
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-email">Contact email</Label>
            <Input
              id="s-email"
              type="email"
              value={val('footerEmail')}
              onChange={(e) => setField('footerEmail', e.target.value)}
              placeholder="hello@yourstore.com"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-phone">Contact phone</Label>
            <Input
              id="s-phone"
              value={val('footerPhone')}
              onChange={(e) => setField('footerPhone', e.target.value)}
              placeholder="+92 300 1234567"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="s-address">Address</Label>
            <Input
              id="s-address"
              value={val('footerAddress')}
              onChange={(e) => setField('footerAddress', e.target.value)}
              placeholder="128 Market Lane, Charsadda, KPK"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="s-about">Footer about blurb</Label>
            <Textarea
              id="s-about"
              value={val('footerAbout')}
              onChange={(e) => setField('footerAbout', e.target.value)}
              rows={3}
              placeholder="Tell shoppers what makes your store special…"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="s-footerTag">Footer closing line</Label>
            <Input
              id="s-footerTag"
              value={val('footerTag')}
              onChange={(e) => setField('footerTag', e.target.value)}
              placeholder="Crafted with love in Charsadda, KPK"
            />
            <p className="text-xs text-muted-foreground">
              Small line next to the copyright at the bottom of every page.
            </p>
          </div>
          <div className="sm:col-span-2 rounded-lg border bg-muted/30 p-3 text-xs text-muted-foreground flex items-start gap-2">
            <MapPin className="size-4 shrink-0 mt-0.5" />
            <p>
              Facebook, Instagram, TikTok and other social links are managed on the{' '}
              <strong className="text-foreground">Social Links</strong> page — they appear in the
              footer automatically once added there.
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
              value={val('announcement')}
              onChange={(e) => setField('announcement', e.target.value)}
              placeholder="Free shipping on orders over Rs. 4,000 — nationwide."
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

      {/* Invoice / packing slip */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="size-4" /> Invoice &amp; packing slip
          </CardTitle>
          <CardDescription>
            Printed when packing orders for delivery. Uses your logo and contact details above.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="s-invoiceNote">Invoice thank-you note</Label>
            <Textarea
              id="s-invoiceNote"
              value={val('invoiceNote')}
              onChange={(e) => setField('invoiceNote', e.target.value)}
              rows={2}
              placeholder="Thank you for shopping with us! If you have any questions about this order, WhatsApp us."
            />
            <p className="text-xs text-muted-foreground">
              Printed at the bottom of every invoice, under the totals.
            </p>
          </div>
          <div className="flex items-start gap-3 rounded-lg border bg-muted/30 p-3">
            <ImageIcon className="size-4 shrink-0 mt-0.5 text-muted-foreground" />
            <p className="text-xs text-muted-foreground">
              Print an invoice from <strong className="text-foreground">Orders → print icon</strong> or
              inside any order&apos;s detail view. A4-friendly, one page per order.
            </p>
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
