'use client'

import { useState } from 'react'
import { Shield, Power, UserPlus, Bell, MessageCircle, Percent, Package, CheckCircle2, Loader2, AlertTriangle } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { usePlatformSettings, useSavePlatformSettings } from '@/lib/queries'

/**
 * PlatformSettingsManager — super admin's system-level controls.
 * Maintenance mode, registration toggle, default commission, product cap,
 * order approval threshold, announcement bar, super admin WhatsApp.
 * All changes are audit-logged server-side.
 */
export function PlatformSettingsManager() {
  const { data, isLoading } = usePlatformSettings()
  const save = useSavePlatformSettings()
  const [form, setForm] = useState<Record<string, string>>({})

  // sync form when data loads (one-time)
  const current = { ...data, ...form }
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }))
  const toggle = (k: string, on: boolean) => setForm((f) => ({ ...f, [k]: on ? 'true' : 'false' }))

  const handleSave = () => {
    save.mutate(form, {
      onSuccess: () => { toast.success('Platform settings saved'); setForm({}) },
      onError: (e: any) => toast.error('Failed', { description: e.message }),
    })
  }

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Card className="border-primary/30 bg-primary/5 py-0">
        <CardContent className="p-4 flex items-start gap-3">
          <div className="size-10 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0"><Shield className="size-5" /></div>
          <div className="min-w-0 flex-1">
            <div className="font-medium">Platform control center</div>
            <p className="text-sm text-muted-foreground mt-0.5">
              System-level controls. Every change is audit-logged. Use carefully — maintenance mode takes the whole storefront offline.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Maintenance + registrations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><Power className="size-4 text-amber-600" /> System state</CardTitle>
          <CardDescription>Control the whole marketplace in one click.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Row
            icon={<Power className="size-4" />}
            label="Maintenance mode"
            description="Takes the storefront offline (shows a 'be right back' page). Admin still works."
            danger
          >
            <Switch checked={current.maintenanceMode === 'true'} onCheckedChange={(v) => toggle('maintenanceMode', v)} />
          </Row>
          <Row
            icon={<UserPlus className="size-4" />}
            label="Allow new seller registrations"
            description="When off, /sell rejects new sign-ups and asks applicants to contact you."
          >
            <Switch checked={current.registrationsEnabled !== 'false'} onCheckedChange={(v) => toggle('registrationsEnabled', v)} />
          </Row>
        </CardContent>
      </Card>

      {/* Announcement bar */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><Bell className="size-4 text-primary" /> Announcement bar</CardTitle>
          <CardDescription>The scrolling banner at the top of the storefront.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Row label="Show announcement bar" icon={<Bell className="size-4" />}>
            <Switch checked={current.announcementActive === 'true'} onCheckedChange={(v) => toggle('announcementActive', v)} />
          </Row>
          <div className="space-y-1.5">
            <Label htmlFor="ann">Announcement text</Label>
            <Textarea id="ann" value={current.announcement || ''} onChange={(e) => set('announcement', e.target.value)} rows={2} placeholder="Free delivery on orders above Rs. 4,000 — nationwide. COD available." />
          </div>
        </CardContent>
      </Card>

      {/* Marketplace economics */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><Percent className="size-4 text-emerald-600" /> Marketplace economics</CardTitle>
          <CardDescription>Default commission + product cap for new shops.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="com" className="flex items-center gap-1.5"><Percent className="size-3.5" /> Default commission %</Label>
            <Input id="com" type="number" min={0} max={100} step={0.5} value={current.defaultCommissionPct || '0'} onChange={(e) => set('defaultCommissionPct', e.target.value)} />
            <p className="text-xs text-muted-foreground">Applied to newly-approved shops. Editable per shop in Users &amp; Sellers.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="maxp" className="flex items-center gap-1.5"><Package className="size-3.5" /> Max products per shop</Label>
            <Input id="maxp" type="number" min={1} value={current.maxProductsPerShop || '500'} onChange={(e) => set('maxProductsPerShop', e.target.value)} />
            <p className="text-xs text-muted-foreground">Sellers can't list more than this in a single shop.</p>
          </div>
        </CardContent>
      </Card>

      {/* Order approval threshold */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><AlertTriangle className="size-4 text-rose-600" /> High-value order approval</CardTitle>
          <CardDescription>Require manual approval for large orders (anti-scam).</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Row label="Require approval for orders above threshold">
            <Switch checked={current.requireOrderApproval === 'true'} onCheckedChange={(v) => toggle('requireOrderApproval', v)} />
          </Row>
          <div className="space-y-1.5">
            <Label htmlFor="thr">Approval threshold (Rs.)</Label>
            <Input id="thr" type="number" min={0} value={current.orderApprovalThreshold || '10000'} onChange={(e) => set('orderApprovalThreshold', e.target.value)} />
            <p className="text-xs text-muted-foreground">Orders above this amount are held for admin review before the seller can ship.</p>
          </div>
        </CardContent>
      </Card>

      {/* Super admin WhatsApp */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><MessageCircle className="size-4 text-emerald-600" /> Super admin contact</CardTitle>
          <CardDescription>Where prospective sellers + pending applicants reach you.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-1.5">
          <Label htmlFor="wa">Your WhatsApp number (international format, no +)</Label>
          <Input id="wa" value={current.adminWhatsapp || ''} onChange={(e) => set('adminWhatsapp', e.target.value)} placeholder="92XXXXXXXXXX" />
          <p className="text-xs text-muted-foreground">Shown on the /contact page + the pending-approval screen so sellers can chat with you.</p>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={handleSave} disabled={save.isPending || Object.keys(form).length === 0}>
          {save.isPending ? <Loader2 className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
          Save platform settings
        </Button>
      </div>
    </div>
  )
}

function Row({ icon, label, description, danger, children }: { icon?: React.ReactNode; label: string; description?: string; danger?: boolean; children: React.ReactNode }) {
  return (
    <div className={`flex items-center justify-between rounded-lg border p-3 ${danger ? 'border-amber-300 bg-amber-50' : ''}`}>
      <div className="flex items-start gap-2 min-w-0 flex-1">
        {icon && <span className="text-muted-foreground mt-0.5">{icon}</span>}
        <div className="min-w-0">
          <div className="text-sm font-medium">{label}</div>
          {description && <div className="text-xs text-muted-foreground">{description}</div>}
        </div>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}
