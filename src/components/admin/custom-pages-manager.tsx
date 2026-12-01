'use client'

import { useState } from 'react'
import { Plus, Pencil, Trash2, FileText, GripVertical, ExternalLink, Eye, EyeOff } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
  useCustomPages,
  useSaveCustomPage,
  useDeleteCustomPage,
} from '@/lib/queries'
import type { CustomPage } from '@/lib/types'
import { ImageUpload } from './image-upload'

type FormState = {
  id?: string
  title: string
  slug: string
  excerpt: string
  icon: string
  content: string
  showInNav: boolean
  showInFooter: boolean
  footerSection: 'company' | 'customer' | 'about'
  sortOrder: string
  seoTitle: string
  seoDescription: string
  status: 'draft' | 'published'
}

const EMPTY_FORM: FormState = {
  title: '',
  slug: '',
  excerpt: '',
  icon: '',
  content: '',
  showInNav: true,
  showInFooter: true,
  footerSection: 'company',
  sortOrder: '0',
  seoTitle: '',
  seoDescription: '',
  status: 'published',
}

const HTML_TOOLBAR_BUTTONS: { label: string; insert: string }[] = [
  { label: 'H2', insert: '<h2>Heading</h2>' },
  { label: 'H3', insert: '<h3>Subheading</h3>' },
  { label: '¶', insert: '<p>New paragraph</p>' },
  { label: '• List', insert: '<ul><li>Item 1</li><li>Item 2</li></ul>' },
  { label: '1. List', insert: '<ol><li>First</li><li>Second</li></ol>' },
  { label: 'B', insert: '<strong>Bold text</strong>' },
  { label: 'I', insert: '<em>Italic text</em>' },
  { label: 'Link', insert: '<a href="https://...">Link text</a>' },
]

export function CustomPagesManager() {
  const { data: pages, isLoading } = useCustomPages()
  const save = useSaveCustomPage()
  const del = useDeleteCustomPage()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<CustomPage | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [deleteTarget, setDeleteTarget] = useState<CustomPage | null>(null)
  const [showPreview, setShowPreview] = useState(false)
  const [pageImage, setPageImage] = useState('')

  const openCreate = () => {
    setEditing(null)
    setForm({ ...EMPTY_FORM, sortOrder: String((pages?.length ?? 0) + 1) })
    setShowPreview(false)
    setPageImage('')
    setDialogOpen(true)
  }

  const openEdit = (p: CustomPage) => {
    setEditing(p)
    setForm({
      id: p.id,
      title: p.title,
      slug: p.slug,
      excerpt: p.excerpt,
      icon: p.icon ?? '',
      content: p.content,
      showInNav: p.showInNav,
      showInFooter: p.showInFooter,
      footerSection: p.footerSection as 'company' | 'customer' | 'about',
      sortOrder: String(p.sortOrder),
      seoTitle: p.seoTitle ?? '',
      seoDescription: p.seoDescription ?? '',
      status: p.status as 'draft' | 'published',
    })
    setShowPreview(false)
    setPageImage('')
    setDialogOpen(true)
  }

  const handleSlugFromTitle = (title: string) => {
    const slug = title.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/[\s-]+/g, '-').replace(/(^-|-$)/g, '')
    setForm((f) => ({ ...f, title, slug: f.slug && editing ? f.slug : slug }))
  }

  const insertHtml = (html: string) => {
    setForm((f) => ({ ...f, content: f.content + '\n' + html }))
  }

  const handleSave = () => {
    if (!form.title.trim()) return toast.error('Title is required')
    if (!form.slug.trim()) return toast.error('Slug is required')
    save.mutate(
      {
        id: form.id,
        title: form.title.trim(),
        slug: form.slug.trim(),
        excerpt: form.excerpt.trim(),
        icon: form.icon.trim() || null,
        content: form.content,
        showInNav: form.showInNav,
        showInFooter: form.showInFooter,
        footerSection: form.footerSection,
        sortOrder: Number(form.sortOrder || 0),
        seoTitle: form.seoTitle.trim() || null,
        seoDescription: form.seoDescription.trim() || null,
        status: form.status,
      },
      {
        onSuccess: () => {
          toast.success(editing ? 'Page updated' : 'Page created')
          setDialogOpen(false)
        },
        onError: (e) => toast.error('Failed to save', { description: e.message }),
      }
    )
  }

  const handleToggleStatus = (p: CustomPage) => {
    save.mutate(
      { id: p.id, status: p.status === 'published' ? 'draft' : 'published' },
      {
        onSuccess: () =>
          toast.success(
            `${p.title} ${p.status === 'published' ? 'unpublished' : 'published'}`
          ),
        onError: (e) => toast.error('Failed', { description: e.message }),
      }
    )
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    del.mutate(deleteTarget.id, {
      onSuccess: () => {
        toast.success(`Deleted ${deleteTarget.title}`)
        setDeleteTarget(null)
      },
      onError: (e) => toast.error('Failed', { description: e.message }),
    })
  }

  return (
    <div className="space-y-4">
      <Card className="border-primary/30 bg-primary/5">
        <CardContent className="p-4 flex items-start gap-3">
          <div className="size-10 rounded-full bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <FileText className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="font-medium">Create and manage your pages</div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Add About, Contact, Shipping, Returns, Privacy, Terms — or any new page. Pages with
              "Show in nav" appear as buttons in the storefront header. Pages with "Show in footer"
              appear in the footer section you choose. No developer needed.
            </p>
          </div>
          <Button onClick={openCreate} className="shrink-0 ml-auto">
            <Plus className="size-4" />
            New Page
          </Button>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      ) : !pages || pages.length === 0 ? (
        <Card className="py-0">
          <CardContent className="p-10 flex flex-col items-center justify-center gap-3 text-center">
            <div className="size-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center">
              <FileText className="size-6" />
            </div>
            <div>
              <div className="font-medium">No pages yet</div>
              <p className="text-sm text-muted-foreground">Create your first page (About, Contact, etc.).</p>
            </div>
            <Button onClick={openCreate}>
              <Plus className="size-4" />
              New Page
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {pages
            .slice()
            .sort((a, b) => a.sortOrder - b.sortOrder)
            .map((p) => (
              <Card key={p.id} className="py-0">
                <CardContent className="p-3 flex items-center gap-3">
                  <div className="text-muted-foreground/40 hidden sm:block shrink-0">
                    <GripVertical className="size-4" />
                  </div>
                  <div className="size-10 rounded-lg bg-muted flex items-center justify-center text-xl shrink-0">
                    {p.icon || '📄'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium">{p.title}</span>
                      <code className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                        /pages/{p.slug}
                      </code>
                      {p.status === 'published' ? (
                        <Badge className="bg-emerald-100 text-emerald-900 border-emerald-200">Published</Badge>
                      ) : (
                        <Badge variant="secondary">Draft</Badge>
                      )}
                      {p.showInNav && <Badge variant="outline">Nav</Badge>}
                      {p.showInFooter && (
                        <Badge variant="outline">
                          Footer · {p.footerSection}
                        </Badge>
                      )}
                    </div>
                    {p.excerpt && (
                      <p className="text-sm text-muted-foreground truncate mt-0.5">{p.excerpt}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleToggleStatus(p)}
                      aria-label={`Toggle publish ${p.title}`}
                      title={p.status === 'published' ? 'Unpublish' : 'Publish'}
                    >
                      {p.status === 'published' ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                    </Button>
                    {p.status === 'published' && (
                      <Button asChild variant="ghost" size="icon" aria-label={`View ${p.title}`}>
                        <a href={`/pages/${p.slug}`} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="size-4" />
                        </a>
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openEdit(p)}
                      aria-label={`Edit ${p.title}`}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setDeleteTarget(p)}
                      aria-label={`Delete ${p.title}`}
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
        <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Page' : 'New Page'}</DialogTitle>
            <DialogDescription>
              {editing
                ? 'Update page content and visibility settings.'
                : 'Create a new page. It can appear as a header button and/or in the footer.'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="cp-title">Title *</Label>
              <Input
                id="cp-title"
                value={form.title}
                onChange={(e) => handleSlugFromTitle(e.target.value)}
                placeholder="About Us"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cp-slug">Slug *</Label>
              <div className="flex items-center gap-1.5">
                <span className="text-sm text-muted-foreground whitespace-nowrap">/pages/</span>
                <Input
                  id="cp-slug"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="about"
                  className="flex-1"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cp-icon">Icon (emoji, optional)</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="cp-icon"
                  value={form.icon}
                  onChange={(e) => setForm({ ...form, icon: e.target.value })}
                  placeholder="🏪"
                />
                <div className="size-9 rounded-md bg-muted flex items-center justify-center text-xl shrink-0">
                  {form.icon || '📄'}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cp-order">Sort order</Label>
              <Input
                id="cp-order"
                type="number"
                min="0"
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="cp-excerpt">Excerpt (short description, for SEO + cards)</Label>
              <Textarea
                id="cp-excerpt"
                value={form.excerpt}
                onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
                rows={2}
                placeholder="A one-line summary of this page."
              />
            </div>

            {/* Content editor */}
            <div className="space-y-1.5 sm:col-span-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="cp-content">Content (HTML)</Label>
                <div className="flex items-center gap-2">
                  <div className="flex flex-wrap gap-1">
                    {HTML_TOOLBAR_BUTTONS.map((b) => (
                      <Button
                        key={b.label}
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        onClick={() => insertHtml(b.insert)}
                      >
                        {b.label}
                      </Button>
                    ))}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7"
                    onClick={() => setShowPreview((s) => !s)}
                  >
                    {showPreview ? 'Edit' : 'Preview'}
                  </Button>
                </div>
              </div>
              {showPreview ? (
                <div
                  className="min-h-[200px] rounded-md border p-4 bg-muted/30 prose-content
                    [&_h2]:text-xl [&_h2]:font-bold [&_h2]:mb-2 [&_h2]:mt-4
                    [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:mb-1.5
                    [&_p]:mb-3 [&_p]:text-sm
                    [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:mb-3 [&_ul]:text-sm
                    [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:mb-3 [&_ol]:text-sm
                    [&_strong]:font-semibold [&_a]:text-primary [&_a]:underline"
                  dangerouslySetInnerHTML={{ __html: form.content || '<p class="text-muted-foreground italic">Nothing to preview yet.</p>' }}
                />
              ) : (
                <Textarea
                  id="cp-content"
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  rows={10}
                  placeholder="<h2>Our Story</h2><p>Write your page content here using HTML…</p>"
                  className="font-mono text-xs"
                />
              )}
              <p className="text-xs text-muted-foreground">
                Use HTML tags (h2, h3, p, ul, ol, strong, em, a). The toolbar inserts snippets —
                edit them as needed.
              </p>
              <div className="rounded-lg border bg-muted/20 p-3">
                <ImageUpload
                  label="Add a team/CEO/story image"
                  value={pageImage}
                  onChange={(url) => {
                    setPageImage(url)
                    if (url) {
                      insertHtml(`<figure><img src="${url}" alt="Team or company story" /><figcaption>Write a caption here</figcaption></figure>`)
                    }
                  }}
                  size="sm"
                  hint="Upload a photo, then edit the generated HTML caption and alt text in the editor."
                />
              </div>
            </div>

            {/* Visibility */}
            <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-lg border p-3 bg-muted/20">
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch
                  checked={form.showInNav}
                  onCheckedChange={(v) => setForm({ ...form, showInNav: v })}
                />
                <span className="text-sm">Show in header nav</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <Switch
                  checked={form.showInFooter}
                  onCheckedChange={(v) => setForm({ ...form, showInFooter: v })}
                />
                <span className="text-sm">Show in footer</span>
              </label>
              <div className="space-y-1">
                <Label htmlFor="cp-section" className="text-xs">Footer section</Label>
                <Select
                  value={form.footerSection}
                  onValueChange={(v) => setForm({ ...form, footerSection: v as any })}
                  disabled={!form.showInFooter}
                >
                  <SelectTrigger id="cp-section" className="h-8">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="company">Company</SelectItem>
                    <SelectItem value="customer">Customer Service</SelectItem>
                    <SelectItem value="about">About</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* SEO */}
            <div className="space-y-1.5">
              <Label htmlFor="cp-seo-title">SEO title (optional)</Label>
              <Input
                id="cp-seo-title"
                value={form.seoTitle}
                onChange={(e) => setForm({ ...form, seoTitle: e.target.value })}
                placeholder="Overrides default browser title"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cp-status">Status</Label>
              <Select
                value={form.status}
                onValueChange={(v) => setForm({ ...form, status: v as 'draft' | 'published' })}
              >
                <SelectTrigger id="cp-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="draft">Draft (hidden)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="cp-seo-desc">SEO description (optional)</Label>
              <Textarea
                id="cp-seo-desc"
                value={form.seoDescription}
                onChange={(e) => setForm({ ...form, seoDescription: e.target.value })}
                rows={2}
                placeholder="Meta description for search engines"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={save.isPending}>
              {save.isPending ? 'Saving…' : 'Save Page'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete page?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete <strong>{deleteTarget?.title}</strong> and remove it from the
              storefront nav and footer. This cannot be undone.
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
