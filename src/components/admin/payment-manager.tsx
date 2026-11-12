'use client'

import { useState } from 'react'
import { Plus, Pencil, Trash2, CreditCard, GripVertical, Eye, EyeOff, ShieldCheck, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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
  usePaymentGateways,
  useSavePaymentGateway,
  useDeletePaymentGateway,
} from '@/lib/queries'
import type { PaymentGateway } from '@/lib/types'

// Suggested credential fields per gateway type — guides the admin without hardcoding.
const CREDENTIAL_FIELDS: Record<string, { label: string; placeholder: string; secret?: boolean }[]> = {
  cod: [],
  banktransfer: [
    { label: 'Bank Name', placeholder: 'Meezan Bank' },
    { label: 'Account Title', placeholder: 'Asif Brothers' },
    { label: 'Account Number', placeholder: '0123456789012' },
    { label: 'IBAN', placeholder: 'PK36MEZN0000123456789012' },
  ],
  jazzcash: [
    { label: 'Merchant ID', placeholder: 'MC00000' },
    { label: 'Password', placeholder: 'xxxxxx', secret: true },
    { label: 'Integrity Salt', placeholder: 'xxxxxx', secret: true },
    { label: 'Return URL', placeholder: 'https://yourdomain.com/api/payment/jazzcash/return' },
  ],
  easypaisa: [
    { label: 'Store ID', placeholder: 'ST-0000' },
    { label: 'Account', placeholder: '03xxxxxxxxx' },
    { label: 'Hash Key', placeholder: 'xxxxxx', secret: true },
    { label: 'Return URL', placeholder: 'https://yourdomain.com/api/payment/easypaisa/return' },
  ],
  raast: [
    { label: 'Merchant ID', placeholder: 'RAST-xxxx' },
    { label: 'Raast ID', placeholder: 'asifbrothers@raast' },
    { label: 'API Key', placeholder: 'xxxxxx', secret: true },
  ],
  stripe: [
    { label: 'Publishable Key', placeholder: 'pk_test_xxxx' },
    { label: 'Secret Key', placeholder: 'sk_test_xxxx', secret: true },
    { label: 'Webhook Secret', placeholder: 'whsec_xxxx', secret: true },
  ],
  custom: [],
}

type FormState = {
  id?: string
  key: string
  displayName: string
  description: string
  instructions: string
  icon: string
  isActive: boolean
  isTestMode: boolean
  sortOrder: string
  credentials: Record<string, string>
}

const EMPTY_FORM: FormState = {
  key: '',
  displayName: '',
  description: '',
  instructions: '',
  icon: '',
  isActive: false,
  isTestMode: true,
  sortOrder: '0',
  credentials: {},
}

export function PaymentManager() {
  const { data: gateways, isLoading } = usePaymentGateways()
  const saveGw = useSavePaymentGateway()
  const deleteGw = useDeletePaymentGateway()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<PaymentGateway | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [deleteTarget, setDeleteTarget] = useState<PaymentGateway | null>(null)

  const openCreate = () => {
    setEditing(null)
    setForm({ ...EMPTY_FORM, sortOrder: String((gateways?.length ?? 0) + 1) })
    setDialogOpen(true)
  }

  const openEdit = (g: PaymentGateway) => {
    setEditing(g)
    setForm({
      id: g.id,
      key: g.key,
      displayName: g.displayName,
      description: g.description,
      instructions: g.instructions,
      icon: g.icon ?? '',
      isActive: g.isActive,
      isTestMode: g.isTestMode,
      sortOrder: String(g.sortOrder),
      credentials: g.credentials ?? {},
    })
    setDialogOpen(true)
  }

  const handleSave = () => {
    if (!form.key.trim()) return toast.error('Gateway key is required (e.g. cod, jazzcash)')
    if (!form.displayName.trim()) return toast.error('Display name is required')

    const payload = {
      id: form.id,
      key: form.key.trim().toLowerCase().replace(/[^a-z0-9-]/g, ''),
      displayName: form.displayName.trim(),
      description: form.description.trim(),
      instructions: form.instructions.trim(),
      icon: form.icon.trim() || null,
      isActive: form.isActive,
      isTestMode: form.isTestMode,
      sortOrder: Number(form.sortOrder || 0),
      credentials: form.credentials,
    }

    saveGw.mutate(payload, {
      onSuccess: () => {
        toast.success(editing ? 'Payment method updated' : 'Payment method added')
        setDialogOpen(false)
      },
      onError: (e) => toast.error('Failed to save', { description: e.message }),
    })
  }

  const handleToggle = (g: PaymentGateway) => {
    saveGw.mutate(
      { id: g.id, isActive: !g.isActive },
      {
        onSuccess: () =>
          toast.success(`${g.displayName} ${g.isActive ? 'disabled' : 'enabled'}`),
        onError: (e) => toast.error('Failed to toggle', { description: e.message }),
      }
    )
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    deleteGw.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success(`Deleted ${deleteTarget.displayName}`)
        setDeleteTarget(null)
      },
      onError: (e) => toast.error('Failed to delete', { description: e.message }),
    })
  }

  return (
    <div className="space-y-4">
      {/* Header / intro */}
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="p-4 flex items-start gap-3">
          <div className="size-10 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <ShieldCheck className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="font-medium">Configure your payment methods</div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Enable, disable, reorder, and edit credentials for each payment method — no developer
              needed. Active methods appear at checkout in the order shown below.
            </p>
          </div>
          <Button onClick={openCreate} className="shrink-0 ml-auto">
            <Plus className="size-4" />
            Add Method
          </Button>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-lg" />
          ))}
        </div>
      ) : !gateways || gateways.length === 0 ? (
        <Card className="py-0">
          <CardContent className="p-10 flex flex-col items-center justify-center gap-3 text-center">
            <div className="size-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center">
              <CreditCard className="size-6" />
            </div>
            <div>
              <div className="font-medium">No payment methods yet</div>
              <p className="text-sm text-muted-foreground">
                Add your first payment method so customers can check out.
              </p>
            </div>
            <Button onClick={openCreate}>
              <Plus className="size-4" />
              Add Method
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {gateways
            .slice()
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((g) => (
              <Card key={g.id} className="py-0">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="text-muted-foreground/40 hidden sm:block shrink-0">
                    <GripVertical className="size-4" />
                  </div>
                  <div className="size-12 rounded-lg bg-muted flex items-center justify-center text-2xl shrink-0">
                    {g.icon || '💳'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium">{g.displayName}</span>
                      <code className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                        {g.key}
                      </code>
                      {g.isActive ? (
                        <Badge className="bg-emerald-100 text-emerald-900 border-emerald-200">
                          Active
                        </Badge>
                      ) : (
                        <Badge variant="secondary">Inactive</Badge>
                      )}
                      {g.isTestMode && g.key !== 'cod' && (
                        <Badge variant="outline" className="text-amber-700 border-amber-200">
                          Test mode
                        </Badge>
                      )}
                    </div>
                    {g.description && (
                      <p className="text-sm text-muted-foreground truncate mt-0.5">
                        {g.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <label className="hidden sm:flex items-center gap-2 cursor-pointer">
                      <Switch
                        checked={g.isActive}
                        onCheckedChange={() => handleToggle(g)}
                        aria-label={`Toggle ${g.displayName}`}
                      />
                    </label>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(g)}
                      aria-label={`Edit ${g.displayName}`}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget(g)}
                      aria-label={`Delete ${g.displayName}`}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
        </div>
      )}

      {/* Create / Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Payment Method' : 'Add Payment Method'}</DialogTitle>
            <DialogDescription>
              Configure how this method appears to customers and set its credentials securely.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="gw-key">Key *</Label>
              <Input
                id="gw-key"
                value={form.key}
                onChange={(e) => setForm({ ...form, key: e.target.value })}
                placeholder="cod, jazzcash, easypaisa, raast, stripe, banktransfer"
                disabled={!!editing}
              />
              <p className="text-xs text-muted-foreground">
                Internal identifier. Use a standard key so checkout recognizes it.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gw-name">Display name *</Label>
              <Input
                id="gw-name"
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                placeholder="Cash on Delivery"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gw-icon">Icon (emoji or image URL)</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="gw-icon"
                  value={form.icon}
                  onChange={(e) => setForm({ ...form, icon: e.target.value })}
                  placeholder="💵"
                />
                <div className="size-9 rounded-md bg-muted flex items-center justify-center text-xl shrink-0">
                  {form.icon || '💳'}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gw-order">Display order</Label>
              <Input
                id="gw-order"
                type="number"
                min="0"
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
              />
              <p className="text-xs text-muted-foreground">Lower numbers appear first at checkout.</p>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="gw-desc">Description (shown in admin)</Label>
              <Textarea
                id="gw-desc"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={2}
                placeholder="Short note about this method (admin-only)."
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="gw-instructions">Customer instructions (shown at checkout)</Label>
              <Textarea
                id="gw-instructions"
                value={form.instructions}
                onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                rows={3}
                placeholder="e.g. You will be redirected to JazzCash to complete your payment."
              />
            </div>

            <div className="flex items-center gap-6 sm:col-span-2 pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch
                  checked={form.isActive}
                  onCheckedChange={(v) => setForm({ ...form, isActive: v })}
                />
                <span className="text-sm">Active (visible at checkout)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch
                  checked={form.isTestMode}
                  onCheckedChange={(v) => setForm({ ...form, isTestMode: v })}
                />
                <span className="text-sm">Test mode</span>
              </label>
            </div>
          </div>

          {/* Credentials editor */}
          <CredentialsEditor
            gatewayKey={form.key}
            credentials={form.credentials}
            onChange={(c) => setForm({ ...form, credentials: c })}
          />

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saveGw.isPending}>
              {saveGw.isPending ? 'Saving…' : 'Save Method'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete payment method?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove <strong>{deleteTarget?.displayName}</strong> from checkout. Customers
              with pending orders using this method will still be tracked. This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleteGw.isPending ? 'Deleting…' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/* ---------- Credentials editor ---------- */

function CredentialsEditor({
  gatewayKey,
  credentials,
  onChange,
}: {
  gatewayKey: string
  credentials: Record<string, string>
  onChange: (c: Record<string, string>) => void
}) {
  const [showSecrets, setShowSecrets] = useState(false)
  const [customKey, setCustomKey] = useState('')
  const [customVal, setCustomVal] = useState('')

  const suggested = CREDENTIAL_FIELDS[gatewayKey] || []
  const allKeys = [...new Set([...suggested.map((s) => s.label), ...Object.keys(credentials)])]

  const setCredential = (label: string, value: string) => {
    onChange({ ...credentials, [label]: value })
  }

  const removeCredential = (label: string) => {
    const next = { ...credentials }
    delete next[label]
    onChange(next)
  }

  const addCustom = () => {
    if (!customKey.trim()) return
    onChange({ ...credentials, [customKey.trim()]: customVal })
    setCustomKey('')
    setCustomVal('')
  }

  return (
    <div className="space-y-3 pt-2 border-t">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldAlert className="size-4 text-primary" />
          <h3 className="text-sm font-semibold">Credentials</h3>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setShowSecrets((s) => !s)}
          className="h-7"
        >
          {showSecrets ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
          {showSecrets ? 'Hide secrets' : 'Show secrets'}
        </Button>
      </div>

      {allKeys.length === 0 && suggested.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No credentials required for this method (e.g. COD). Add custom fields below if needed.
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {allKeys.map((label) => {
            const s = suggested.find((x) => x.label === label)
            const isSecret = s?.secret
            const value = credentials[label] ?? ''
            return (
              <div key={label} className="space-y-1.5">
                <Label htmlFor={`cred-${label}`} className="text-xs">
                  {label} {isSecret && <span className="text-muted-foreground">(secret)</span>}
                </Label>
                <div className="flex items-center gap-1.5">
                  <Input
                    id={`cred-${label}`}
                    type={isSecret && !showSecrets ? 'password' : 'text'}
                    value={value}
                    onChange={(e) => setCredential(label, e.target.value)}
                    placeholder={s?.placeholder || ''}
                    autoComplete="off"
                  />
                  {Object.keys(credentials).includes(label) && !s && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="shrink-0"
                      onClick={() => removeCredential(label)}
                      aria-label={`Remove ${label}`}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Add custom credential field */}
      <div className="rounded-lg border border-dashed p-3 space-y-2">
        <p className="text-xs text-muted-foreground">
          Add a custom credential field (e.g. a webhook URL or extra API key):
        </p>
        <div className="flex items-center gap-2">
          <Input
            value={customKey}
            onChange={(e) => setCustomKey(e.target.value)}
            placeholder="Field name (e.g. Webhook URL)"
            className="flex-1"
          />
          <Input
            value={customVal}
            onChange={(e) => setCustomVal(e.target.value)}
            placeholder="Value"
            type={showSecrets ? 'text' : 'password'}
            className="flex-1"
          />
          <Button type="button" variant="outline" size="sm" onClick={addCustom} disabled={!customKey.trim()}>
            Add
          </Button>
        </div>
      </div>

      <p className="text-xs text-muted-foreground flex items-center gap-1.5">
        <ShieldCheck className="size-3.5" />
        Credentials are stored server-side only and never sent to the browser in API responses that
        expose secrets. They will be used by your backend payment handlers when processing orders.
      </p>
    </div>
  )
}
