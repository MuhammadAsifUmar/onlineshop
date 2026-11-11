'use client'

import { useState } from 'react'
import { Plus, Pencil, Trash2, ImagePlus, ExternalLink, Eye, EyeOff } from 'lucide-react'
import { ImageUpload } from './image-upload'
import { toast } from 'sonner'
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
import { useHeroSlides, useSaveHeroSlide, useDeleteHeroSlide } from '@/lib/queries'
import type { HeroSlide } from '@/lib/types'

type FormState = {
  id?: string
  title: string
  subtitle: string
  image: string
  ctaText: string
  ctaLink: string
  order: string
  isActive: boolean
  bgColor: string
}

const EMPTY_FORM: FormState = {
  title: '',
  subtitle: '',
  image: '',
  ctaText: 'Shop Now',
  ctaLink: '',
  order: '0',
  isActive: true,
  bgColor: '#fef3c7',
}

export function HeroManager() {
  const { data: slides, isLoading } = useHeroSlides(true)
  const saveSlide = useSaveHeroSlide()
  const deleteSlide = useDeleteHeroSlide()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<HeroSlide | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [deleteTarget, setDeleteTarget] = useState<HeroSlide | null>(null)

  const openCreate = () => {
    setEditing(null)
    setForm({ ...EMPTY_FORM, order: String((slides?.length ?? 0) + 1) })
    setDialogOpen(true)
  }

  const openEdit = (s: HeroSlide) => {
    setEditing(s)
    setForm({
      id: s.id,
      title: s.title,
      subtitle: s.subtitle,
      image: s.image,
      ctaText: s.ctaText,
      ctaLink: s.ctaLink,
      order: String(s.order),
      isActive: s.isActive,
      bgColor: s.bgColor,
    })
    setDialogOpen(true)
  }

  const handleSave = () => {
    if (!form.title.trim()) return toast.error('Title is required')
    if (!form.image.trim()) return toast.error('Image URL is required')

    const payload = {
      id: form.id,
      title: form.title.trim(),
      subtitle: form.subtitle.trim(),
      image: form.image.trim(),
      ctaText: form.ctaText.trim() || 'Shop Now',
      ctaLink: form.ctaLink.trim() || '/',
      order: Number(form.order || 0),
      isActive: form.isActive,
      bgColor: form.bgColor || '#fef3c7',
    }

    saveSlide.mutate(payload, {
      onSuccess: () => {
        toast.success(editing ? 'Slide updated' : 'Slide created')
        setDialogOpen(false)
      },
      onError: (e) => toast.error('Failed to save slide', { description: e.message }),
    })
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    deleteSlide.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success('Slide deleted')
        setDeleteTarget(null)
      },
      onError: (e) => toast.error('Failed to delete slide', { description: e.message }),
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {slides ? `${slides.length} slide${slides.length === 1 ? '' : 's'}` : 'Loading…'}
        </p>
        <Button onClick={openCreate}>
          <Plus className="size-4" />
          New Slide
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-48 w-full rounded-lg" />
          ))}
        </div>
      ) : !slides || slides.length === 0 ? (
        <Card className="py-0">
          <CardContent className="p-10 flex flex-col items-center justify-center gap-3 text-center">
            <div className="size-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center">
              <ImagePlus className="size-6" />
            </div>
            <div>
              <div className="font-medium">No hero slides yet</div>
              <p className="text-sm text-muted-foreground">
                Create a slide to showcase a shop or promotion on the storefront homepage.
              </p>
            </div>
            <Button onClick={openCreate}>
              <Plus className="size-4" />
              Create Slide
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {slides
            .slice()
            .sort((a, b) => a.order - b.order)
            .map((s) => (
              <Card key={s.id} className="py-0 overflow-hidden">
                <div
                  className="relative h-32 sm:h-40"
                  style={{ backgroundColor: s.bgColor }}
                >
                  {s.image && (
                    <img
                      src={s.image}
                      alt={s.title}
                      className="absolute inset-0 h-full w-full object-cover"
                      loading="lazy"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/20 to-transparent" />
                  <div className="absolute top-2 right-2 flex items-center gap-1">
                    <Badge className="bg-white/90 text-black border-0 shadow-sm">
                      #{s.order}
                    </Badge>
                    {s.isActive ? (
                      <Badge className="bg-emerald-500/90 text-white border-0 shadow-sm">
                        <Eye className="size-3 mr-1" /> Live
                      </Badge>
                    ) : (
                      <Badge className="bg-black/60 text-white border-0 shadow-sm">
                        <EyeOff className="size-3 mr-1" /> Hidden
                      </Badge>
                    )}
                  </div>
                  <div className="absolute bottom-2 left-3 right-3 text-white">
                    <div className="font-semibold text-sm truncate drop-shadow">
                      {s.title}
                    </div>
                    {s.subtitle && (
                      <div className="text-xs text-white/90 truncate drop-shadow">
                        {s.subtitle}
                      </div>
                    )}
                  </div>
                </div>
                <CardContent className="p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="truncate">
                      CTA: <span className="text-foreground font-medium">{s.ctaText}</span>
                    </span>
                    <span className="hidden sm:inline">·</span>
                    <code className="hidden sm:inline text-xs truncate max-w-32">{s.ctaLink}</code>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(s)}
                      aria-label={`Edit ${s.title}`}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget(s)}
                      aria-label={`Delete ${s.title}`}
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
            <DialogTitle>{editing ? 'Edit Slide' : 'New Hero Slide'}</DialogTitle>
            <DialogDescription>
              {editing
                ? 'Update this storefront hero slide.'
                : 'Create a new slide for the storefront homepage carousel.'}
            </DialogDescription>
          </DialogHeader>

          {/* Live preview */}
          {(form.image || form.bgColor) && (
            <div
              className="relative h-40 rounded-lg overflow-hidden border"
              style={{ backgroundColor: form.bgColor || '#fef3c7' }}
            >
              {form.image && (
                <img
                  src={form.image}
                  alt="Preview"
                  className="absolute inset-0 h-full w-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/20 to-transparent" />
              <div className="absolute bottom-3 left-4 right-4 text-white">
                <div className="font-semibold drop-shadow truncate">
                  {form.title || 'Slide title'}
                </div>
                {form.subtitle && (
                  <div className="text-sm text-white/90 drop-shadow truncate">
                    {form.subtitle}
                  </div>
                )}
                {form.ctaText && (
                  <div className="mt-2 inline-block rounded-md bg-white/95 px-2.5 py-1 text-xs font-medium text-black">
                    {form.ctaText}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="h-title">Title *</Label>
              <Input
                id="h-title"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Golden Hive — Pure Mountain Honey"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="h-subtitle">Subtitle</Label>
              <Input
                id="h-subtitle"
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="Raw, unfiltered, harvested by hand."
              />
            </div>

            <div className="sm:col-span-2">
              <ImageUpload
                label="Slide image *"
                value={form.image}
                onChange={(url) => setForm({ ...form, image: url })}
                size="lg"
                hint="Wide hero image, JPG/PNG/WebP — max 10 MB. Recommended 1600×600 or larger."
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="h-cta">CTA text</Label>
              <Input
                id="h-cta"
                value={form.ctaText}
                onChange={(e) => setForm({ ...form, ctaText: e.target.value })}
                placeholder="Shop Now"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="h-link">CTA link</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="h-link"
                  value={form.ctaLink}
                  onChange={(e) => setForm({ ...form, ctaLink: e.target.value })}
                  placeholder="/?shop=golden-hive"
                />
                <ExternalLink className="size-4 text-muted-foreground shrink-0" />
              </div>
              <p className="text-xs text-muted-foreground">
                Tip: use <code>?shop=shop-slug</code> to deep-link to a shop.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="h-order">Display order</Label>
              <Input
                id="h-order"
                type="number"
                min="0"
                value={form.order}
                onChange={(e) => setForm({ ...form, order: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="h-bg">Background color</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.bgColor}
                  onChange={(e) => setForm({ ...form, bgColor: e.target.value })}
                  className="size-9 rounded-md border bg-transparent cursor-pointer shrink-0"
                  aria-label="Pick background color"
                />
                <Input
                  id="h-bg"
                  value={form.bgColor}
                  onChange={(e) => setForm({ ...form, bgColor: e.target.value })}
                  placeholder="#fef3c7"
                />
              </div>
            </div>

            <div className="sm:col-span-2 pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch
                  checked={form.isActive}
                  onCheckedChange={(v) => setForm({ ...form, isActive: v })}
                />
                <span className="text-sm">Active (visible on storefront)</span>
              </label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={saveSlide.isPending}>
              {saveSlide.isPending ? 'Saving…' : 'Save Slide'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete slide?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete <strong>{deleteTarget?.title}</strong> from the
              storefront carousel.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {deleteSlide.isPending ? 'Deleting…' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
