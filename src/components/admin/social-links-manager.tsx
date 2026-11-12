'use client'

import { useState } from 'react'
import { Plus, Pencil, Trash2, Share2, GripVertical, ExternalLink } from 'lucide-react'
import { toast } from 'sonner'
import { SocialIcon } from '@/components/storefront/social-icon'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  useSocialLinks,
  useSaveSocialLink,
  useDeleteSocialLink,
} from '@/lib/queries'
import type { SocialLink } from '@/lib/types'

// Built-in platform options with default icons (emoji fallback) — admin can override.
const PLATFORM_OPTIONS: { value: string; label: string; emoji: string; placeholder: string }[] = [
  { value: 'whatsapp', label: 'WhatsApp', emoji: '💬', placeholder: 'https://wa.me/923000000000' },
  { value: 'facebook', label: 'Facebook', emoji: '📘', placeholder: 'https://facebook.com/yourpage' },
  { value: 'instagram', label: 'Instagram', emoji: '📷', placeholder: 'https://instagram.com/yourhandle' },
  { value: 'youtube', label: 'YouTube', emoji: '▶️', placeholder: 'https://youtube.com/@yourchannel' },
  { value: 'tiktok', label: 'TikTok', emoji: '🎵', placeholder: 'https://tiktok.com/@yourhandle' },
  { value: 'x', label: 'X / Twitter', emoji: '✕', placeholder: 'https://twitter.com/yourhandle' },
  { value: 'linkedin', label: 'LinkedIn', emoji: '💼', placeholder: 'https://linkedin.com/company/yourcompany' },
  { value: 'pinterest', label: 'Pinterest', emoji: '📌', placeholder: 'https://pinterest.com/yourhandle' },
  { value: 'snapchat', label: 'Snapchat', emoji: '👻', placeholder: 'https://snapchat.com/add/yourhandle' },
  { value: 'telegram', label: 'Telegram', emoji: '✈️', placeholder: 'https://t.me/yourhandle' },
  { value: 'email', label: 'Email', emoji: '✉️', placeholder: 'mailto:orders@asifbrothers.com' },
  { value: 'custom', label: 'Custom', emoji: '🔗', placeholder: 'https://your-link.com' },
]

function platformEmoji(platform: string, icon?: string | null): string {
  if (icon) return icon
  return PLATFORM_OPTIONS.find((p) => p.value === platform)?.emoji || '🔗'
}

type FormState = {
  id?: string
  platform: string
  displayName: string
  url: string
  icon: string
  isActive: boolean
  sortOrder: string
}

const EMPTY_FORM: FormState = {
  platform: 'whatsapp',
  displayName: 'WhatsApp',
  url: '',
  icon: '',
  isActive: true,
  sortOrder: '0',
}

export function SocialLinksManager() {
  const { data: links, isLoading } = useSocialLinks()
  const save = useSaveSocialLink()
  const del = useDeleteSocialLink()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<SocialLink | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [deleteTarget, setDeleteTarget] = useState<SocialLink | null>(null)

  const openCreate = () => {
    setEditing(null)
    const usedPlatforms = new Set(links?.map((l) => l.platform))
    const firstUnused = PLATFORM_OPTIONS.find((p) => !usedPlatforms.has(p.value)) ?? PLATFORM_OPTIONS[0]
    setForm({
      ...EMPTY_FORM,
      platform: firstUnused.value,
      displayName: firstUnused.label,
      icon: '',
      sortOrder: String((links?.length ?? 0) + 1),
    })
    setDialogOpen(true)
  }

  const openEdit = (l: SocialLink) => {
    setEditing(l)
    setForm({
      id: l.id,
      platform: l.platform,
      displayName: l.displayName,
      url: l.url,
      icon: l.icon ?? '',
      isActive: l.isActive,
      sortOrder: String(l.sortOrder),
    })
    setDialogOpen(true)
  }

  const handlePlatformChange = (platform: string) => {
    const opt = PLATFORM_OPTIONS.find((p) => p.value === platform)
    setForm((f) => ({
      ...f,
      platform,
      displayName: editing ? f.displayName : (opt?.label ?? f.displayName),
    }))
  }

  const handleSave = () => {
    if (!form.platform) return toast.error('Platform is required')
    if (!form.displayName.trim()) return toast.error('Display name is required')
    if (!form.url.trim() && form.isActive) {
      return toast.error('URL is required to enable this link')
    }
    save.mutate(
      {
        id: form.id,
        platform: form.platform,
        displayName: form.displayName.trim(),
        url: form.url.trim(),
        icon: form.icon.trim() || null,
        isActive: form.isActive,
        sortOrder: Number(form.sortOrder || 0),
      },
      {
        onSuccess: () => {
          toast.success(editing ? 'Link updated' : 'Link added')
          setDialogOpen(false)
        },
        onError: (e) => toast.error('Failed to save', { description: e.message }),
      }
    )
  }

  const handleToggle = (l: SocialLink) => {
    save.mutate(
      { id: l.id, isActive: !l.isActive },
      {
        onSuccess: () => toast.success(`${l.displayName} ${l.isActive ? 'hidden' : 'shown'}`),
        onError: (e) => toast.error('Failed to toggle', { description: e.message }),
      }
    )
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    del.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success(`Deleted ${deleteTarget.displayName}`)
        setDeleteTarget(null)
      },
      onError: (e) => toast.error('Failed to delete', { description: e.message }),
    })
  }

  const selectedPlaceholder = PLATFORM_OPTIONS.find((p) => p.value === form.platform)?.placeholder || 'https://…'

  return (
    <div className="space-y-4">
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="p-4 flex items-start gap-3">
          <div className="size-10 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <Share2 className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="font-medium">Manage your social media links</div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Add links for all your social platforms. Active links appear in the storefront
              footer. Admin can edit URLs, toggle visibility, and reorder — no developer needed.
            </p>
          </div>
          <Button onClick={openCreate} className="shrink-0 ml-auto">
            <Plus className="size-4" />
            Add Link
          </Button>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      ) : !links || links.length === 0 ? (
        <Card className="py-0">
          <CardContent className="p-10 flex flex-col items-center justify-center gap-3 text-center">
            <div className="size-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center">
              <Share2 className="size-6" />
            </div>
            <div>
              <div className="font-medium">No social links yet</div>
              <p className="text-sm text-muted-foreground">Add your first social media link.</p>
            </div>
            <Button onClick={openCreate}>
              <Plus className="size-4" />
              Add Link
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {links
            .slice()
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((l) => (
              <Card key={l.id} className="py-0">
                <CardContent className="p-3 flex items-center gap-3">
                  <div className="text-muted-foreground/40 hidden sm:block shrink-0">
                    <GripVertical className="size-4" />
                  </div>
                  <div className="size-10 rounded-lg bg-muted flex items-center justify-center shrink-0 text-foreground">
                    <SocialIcon platform={l.platform} className="size-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium">{l.displayName}</span>
                      <code className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                        {l.platform}
                      </code>
                      {l.isActive ? (
                        <Badge className="bg-emerald-100 text-emerald-900 border-emerald-200">Shown</Badge>
                      ) : (
                        <Badge variant="secondary">Hidden</Badge>
                      )}
                    </div>
                    {l.url ? (
                      <a
                        href={l.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-primary hover:underline truncate inline-flex items-center gap-1 mt-0.5 max-w-full"
                      >
                        <span className="truncate">{l.url}</span>
                        <ExternalLink className="size-3 shrink-0" />
                      </a>
                    ) : (
                      <span className="text-sm text-muted-foreground italic mt-0.5">No URL set</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Switch
                      checked={l.isActive}
                      onCheckedChange={() => handleToggle(l)}
                      aria-label={`Toggle ${l.displayName}`}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(l)}
                      aria-label={`Edit ${l.displayName}`}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget(l)}
                      aria-label={`Delete ${l.displayName}`}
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
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Social Link' : 'Add Social Link'}</DialogTitle>
            <DialogDescription>
              Choose a platform, set your URL, and toggle visibility. Active links appear in the
              storefront footer.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="sl-platform">Platform *</Label>
              <Select value={form.platform} onValueChange={handlePlatformChange} disabled={!!editing}>
                <SelectTrigger id="sl-platform" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PLATFORM_OPTIONS.map((p) => (
                    <SelectItem key={p.value} value={p.value}>
                      <span className="inline-flex items-center gap-2">
                        <SocialIcon platform={p.value} className="size-4" />
                        {p.label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {editing && (
                <p className="text-xs text-muted-foreground">
                  Platform can't be changed after creation. Delete and re-add if you need a different one.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sl-name">Display name *</Label>
              <Input
                id="sl-name"
                value={form.displayName}
                onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                placeholder="WhatsApp"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sl-url">URL *</Label>
              <Input
                id="sl-url"
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
                placeholder={selectedPlaceholder}
                type="url"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="sl-icon">Custom emoji (optional)</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="sl-icon"
                    value={form.icon}
                    onChange={(e) => setForm({ ...form, icon: e.target.value })}
                    placeholder="Leave blank to use the platform's real icon"
                  />
                  <div className="size-9 rounded-md bg-muted flex items-center justify-center shrink-0">
                    {form.icon ? (
                      <span className="text-xl">{form.icon}</span>
                    ) : (
                      <SocialIcon platform={form.platform} className="size-4" />
                    )}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">Leave blank to use the platform's real icon (shown here).</p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sl-order">Display order</Label>
                <Input
                  id="sl-order"
                  type="number"
                  min="0"
                  value={form.sortOrder}
                  onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                />
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <Switch
                checked={form.isActive}
                onCheckedChange={(v) => setForm({ ...form, isActive: v })}
              />
              <span className="text-sm">Active (visible in storefront footer)</span>
            </label>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={save.isPending}>
              {save.isPending ? 'Saving…' : 'Save Link'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete social link?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the <strong>{deleteTarget?.displayName}</strong> link from the storefront footer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {del.isPending ? 'Deleting…' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
