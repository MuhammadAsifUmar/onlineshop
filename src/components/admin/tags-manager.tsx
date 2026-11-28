'use client'

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, Pencil, Trash2, Tags, GripVertical, ExternalLink, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  useSiteTags,
  useSaveSiteTag,
  useDeleteSiteTag,
} from '@/lib/queries'
import { TAG_ICON_GROUPS, renderTagIcon, resolveTagIcon } from '@/lib/tag-icons'
import type { SiteTag } from '@/lib/types'

const LOCATIONS: { value: string; label: string; hint: string }[] = [
  { value: 'trust-strip', label: 'Trust strip', hint: 'Service promise cards under the hero on the homepage (Free Delivery, COD, …)' },
  { value: 'announcement', label: 'Announcement bar', hint: 'Slim highlight bar shown above the header' },
  { value: 'footer', label: 'Footer badges', hint: 'Small trust pills at the bottom of every page' },
]

const COLOR_PRESETS = [
  '#16a34a', // green
  '#ea580c', // orange
  '#dc2626', // red
  '#7c3aed', // violet
  '#0891b2', // cyan
  '#ca8a04', // yellow
  '#db2777', // pink
  '#334155', // slate
]

type FormState = {
  id?: string
  key: string
  label: string
  text: string
  icon: string
  color: string
  location: string
  link: string
  isActive: boolean
  sortOrder: string
}

const EMPTY_FORM: FormState = {
  key: '',
  label: '',
  text: '',
  icon: 'BadgeCheck',
  color: '#16a34a',
  location: 'trust-strip',
  link: '',
  isActive: true,
  sortOrder: '0',
}

export function TagsManager() {
  const { data: tags, isLoading } = useSiteTags()
  const save = useSaveSiteTag()
  const del = useDeleteSiteTag()

  const [filter, setFilter] = useState<string>('all')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<SiteTag | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [deleteTarget, setDeleteTarget] = useState<SiteTag | null>(null)

  const filtered = useMemo(
    () => (tags ?? []).filter((t) => filter === 'all' || t.location === filter),
    [tags, filter]
  )

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: tags?.length ?? 0 }
    for (const l of LOCATIONS) c[l.value] = (tags ?? []).filter((t) => t.location === l.value).length
    return c
  }, [tags])

  const openCreate = () => {
    setEditing(null)
    setForm({
      ...EMPTY_FORM,
      location: filter !== 'all' ? filter : 'trust-strip',
      sortOrder: String((tags?.length ?? 0) + 1),
    })
    setDialogOpen(true)
  }

  const openEdit = (t: SiteTag) => {
    setEditing(t)
    setForm({
      id: t.id,
      key: t.key ?? '',
      label: t.label,
      text: t.text,
      icon: t.icon,
      color: t.color,
      location: t.location,
      link: t.link ?? '',
      isActive: t.isActive,
      sortOrder: String(t.sortOrder),
    })
    setDialogOpen(true)
  }

  const handleSave = () => {
    if (!form.label.trim()) return toast.error('Label is required')
    save.mutate(
      {
        id: form.id,
        key: form.key.trim() || null,
        label: form.label.trim(),
        text: form.text.trim(),
        icon: form.icon,
        color: form.color,
        location: form.location as 'trust-strip' | 'footer' | 'announcement',
        link: form.link.trim() || null,
        isActive: form.isActive,
        sortOrder: Number(form.sortOrder || 0),
      },
      {
        onSuccess: () => {
          toast.success(editing ? 'Tag updated' : 'Tag added', {
            description: 'The storefront updates instantly.',
          })
          setDialogOpen(false)
        },
        onError: (e: Error) => toast.error('Failed to save', { description: e.message }),
      }
    )
  }

  const handleToggle = (t: SiteTag) => {
    save.mutate(
      { id: t.id, isActive: !t.isActive },
      {
        onSuccess: () => toast.success(`${t.label} ${t.isActive ? 'hidden' : 'shown'}`),
        onError: (e: Error) => toast.error('Failed to toggle', { description: e.message }),
      }
    )
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    del.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success(`Deleted ${deleteTarget.label}`)
        setDeleteTarget(null)
      },
      onError: (e: Error) => toast.error('Failed to delete', { description: e.message }),
    })
  }

  const locationHint = LOCATIONS.find((l) => l.value === form.location)?.hint

  return (
    <div className="space-y-4">
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="p-4 flex items-start gap-3">
          <div className="size-10 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <Tags className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="font-medium">Tags & badges</div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Control every label shown on the storefront — &ldquo;Free Delivery&rdquo;, &ldquo;Cash on
              Delivery&rdquo;, and any new tag you want. Edit the text, icon, color and position, or add
              unlimited new tags. Changes appear on the storefront instantly.
            </p>
          </div>
          <Button onClick={openCreate} className="shrink-0 ml-auto">
            <Plus className="size-4" />
            Add Tag
          </Button>
        </CardContent>
      </Card>

      <Tabs value={filter} onValueChange={setFilter}>
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="all">All ({counts.all ?? 0})</TabsTrigger>
          {LOCATIONS.map((l) => (
            <TabsTrigger key={l.value} value={l.value}>
              {l.label} ({counts[l.value] ?? 0})
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="py-0">
          <CardContent className="p-10 flex flex-col items-center justify-center gap-3 text-center">
            <div className="size-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center">
              <Tags className="size-6" />
            </div>
            <div>
              <div className="font-medium">No tags here yet</div>
              <p className="text-sm text-muted-foreground">
                Add a tag like &ldquo;Free Delivery&rdquo; or &ldquo;7-Day Returns&rdquo;.
              </p>
            </div>
            <Button onClick={openCreate}>
              <Plus className="size-4" />
              Add Tag
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((t) => {
            const Icon = resolveTagIcon(t.icon)
            return (
              <Card key={t.id} className="py-0">
                <CardContent className="p-3 flex items-center gap-3">
                  <div className="text-muted-foreground/40 hidden sm:block shrink-0">
                    <GripVertical className="size-4" />
                  </div>
                  <div
                    className="size-10 rounded-lg flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${t.color}1a`, color: t.color }}
                    aria-hidden
                  >
                    <Icon className="size-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium">{t.label}</span>
                      <code className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                        {t.location}
                      </code>
                      {t.key && (
                        <Badge variant="outline" className="text-[10px]">
                          key: {t.key}
                        </Badge>
                      )}
                      {t.isActive ? (
                        <Badge className="bg-emerald-100 text-emerald-900 border-emerald-200">Shown</Badge>
                      ) : (
                        <Badge variant="secondary">Hidden</Badge>
                      )}
                    </div>
                    {t.text ? (
                      <p className="text-sm text-muted-foreground truncate mt-0.5">{t.text}</p>
                    ) : (
                      <p className="text-sm text-muted-foreground italic mt-0.5">No sub-text</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Switch
                      checked={t.isActive}
                      onCheckedChange={() => handleToggle(t)}
                      aria-label={`Toggle ${t.label}`}
                    />
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(t)}
                      aria-label={`Edit ${t.label}`}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget(t)}
                      aria-label={`Delete ${t.label}`}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Create / Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Tag' : 'Add Tag'}</DialogTitle>
            <DialogDescription>
              Tags render on the storefront automatically — pick where it appears and how it looks.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 gap-4">
            {/* Live preview */}
            <div className="rounded-lg border bg-muted/40 p-3">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-1">
                <Sparkles className="size-3" />
                Live preview
              </p>
              <motion.div
                key={`${form.label}-${form.icon}-${form.color}`}
                initial={{ opacity: 0.4, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex items-center gap-3 rounded-xl border bg-card p-3 shadow-sm"
              >
                <span
                  className="flex size-10 shrink-0 items-center justify-center rounded-full"
                  style={{ backgroundColor: `${form.color}1a`, color: form.color }}
                >
                  {renderTagIcon(form.icon, 'size-5')}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{form.label || 'Your label'}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {form.text || 'Supporting text (optional)'}
                  </p>
                </div>
                {form.link && (
                  <ExternalLink className="size-3 text-muted-foreground ml-auto shrink-0" />
                )}
              </motion.div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="tag-label">Label *</Label>
                <Input
                  id="tag-label"
                  value={form.label}
                  onChange={(e) => setForm({ ...form, label: e.target.value })}
                  placeholder="Free Delivery"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tag-key">Reserved key (optional)</Label>
                <Input
                  id="tag-key"
                  value={form.key}
                  onChange={(e) => setForm({ ...form, key: e.target.value })}
                  placeholder="free-shipping"
                  disabled={editing && !!editing.key ? false : false}
                />
                <p className="text-xs text-muted-foreground">
                  e.g. <code>free-shipping</code> also controls the product-card badge text. Leave blank for a plain tag.
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tag-text">Sub-text</Label>
              <Textarea
                id="tag-text"
                value={form.text}
                onChange={(e) => setForm({ ...form, text: e.target.value })}
                placeholder="On orders over Rs. 4,000"
                rows={2}
              />
              <p className="text-xs text-muted-foreground">
                Placeholders you can use: <code>{'{{freeThreshold}}'}</code> (free-shipping amount),{' '}
                <code>{'{{whatsapp}}'}</code> (your WhatsApp number).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Icon</Label>
                <Select value={form.icon} onValueChange={(v) => setForm({ ...form, icon: v })}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {TAG_ICON_GROUPS.map((g) => (
                      <div key={g.group}>
                        <p className="px-2 py-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                          {g.group}
                        </p>
                        {g.icons.map((name) => (
                          <SelectItem key={name} value={name}>
                            <span className="inline-flex items-center gap-2">
                              {renderTagIcon(name, 'size-4')}
                              {name}
                            </span>
                          </SelectItem>
                        ))}
                      </div>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Color</Label>
                <div className="flex flex-wrap items-center gap-2">
                  {COLOR_PRESETS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setForm({ ...form, color: c })}
                      aria-label={`Use color ${c}`}
                      className={`size-7 rounded-full border-2 transition-transform hover:scale-110 ${
                        form.color.toLowerCase() === c ? 'border-foreground scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                  <input
                    type="color"
                    value={form.color}
                    onChange={(e) => setForm({ ...form, color: e.target.value })}
                    aria-label="Custom color"
                    className="size-7 cursor-pointer rounded border bg-transparent p-0"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Where it appears</Label>
                <Select value={form.location} onValueChange={(v) => setForm({ ...form, location: v })}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LOCATIONS.map((l) => (
                      <SelectItem key={l.value} value={l.value}>
                        {l.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {locationHint && <p className="text-xs text-muted-foreground">{locationHint}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tag-order">Display order</Label>
                <Input
                  id="tag-order"
                  type="number"
                  min="0"
                  value={form.sortOrder}
                  onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">Lower numbers appear first.</p>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tag-link">Link (optional)</Label>
              <Input
                id="tag-link"
                value={form.link}
                onChange={(e) => setForm({ ...form, link: e.target.value })}
                placeholder="/pages/shipping-policy"
              />
              <p className="text-xs text-muted-foreground">
                Make the tag clickable — e.g. link to a policy page or an external site.
              </p>
            </div>

            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <Switch
                checked={form.isActive}
                onCheckedChange={(v) => setForm({ ...form, isActive: v })}
              />
              <span className="text-sm">Active (visible on the storefront)</span>
            </label>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={save.isPending}>
              {save.isPending ? 'Saving…' : 'Save Tag'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete tag?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove <strong>{deleteTarget?.label}</strong> from the storefront. You can
              always re-add it later.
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
