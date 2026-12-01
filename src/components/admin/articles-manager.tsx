'use client'

import { useState } from 'react'
import { Plus, Pencil, Trash2, FileText, ExternalLink, Eye, EyeOff, GripVertical } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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
import { useArticles, useSaveArticle, useDeleteArticle } from '@/lib/queries'
import { ImageUpload } from './image-upload'
import { formatShortDate } from '@/lib/api'
import type { Article } from '@/lib/types'

const HTML_TOOLBAR = [
  { label: 'H2', insert: '<h2>Heading</h2>' },
  { label: 'H3', insert: '<h3>Subheading</h3>' },
  { label: '¶', insert: '<p>New paragraph</p>' },
  { label: '• List', insert: '<ul><li>Item 1</li><li>Item 2</li></ul>' },
  { label: '1. List', insert: '<ol><li>First</li><li>Second</li></ol>' },
  { label: 'B', insert: '<strong>Bold text</strong>' },
  { label: 'I', insert: '<em>Italic text</em>' },
  { label: 'Link', insert: '<a href="https://...">Link text</a>' },
  { label: 'Img', insert: '<img src="https://..." alt="Description" />' },
  { label: 'Quote', insert: '<blockquote>Quoted text</blockquote>' },
]

const EMPTY_FORM = {
  id: undefined as string | undefined,
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  coverImage: '',
  category: '',
  author: process.env.NEXT_PUBLIC_STORE_NAME || "Marketplace",
  tags: '',
  status: 'published' as 'draft' | 'published',
  publishedAt: new Date().toISOString().slice(0, 10),
  seoTitle: '',
  seoDescription: '',
}

export function ArticlesManager() {
  const { data: articles, isLoading } = useArticles()
  const save = useSaveArticle()
  const del = useDeleteArticle()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Article | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [deleteTarget, setDeleteTarget] = useState<Article | null>(null)
  const [showPreview, setShowPreview] = useState(false)

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setShowPreview(false)
    setDialogOpen(true)
  }

  const openEdit = (a: Article) => {
    setEditing(a)
    setForm({
      id: a.id,
      title: a.title,
      slug: a.slug,
      excerpt: a.excerpt,
      content: a.content,
      coverImage: a.coverImage ?? '',
      category: a.category ?? '',
      author: a.author,
      tags: Array.isArray(a.tags) ? a.tags.join(', ') : '',
      status: a.status as 'draft' | 'published',
      publishedAt: a.publishedAt ? a.publishedAt.slice(0, 10) : new Date().toISOString().slice(0, 10),
      seoTitle: a.seoTitle ?? '',
      seoDescription: a.seoDescription ?? '',
    })
    setShowPreview(false)
    setDialogOpen(true)
  }

  const handleTitleChange = (title: string) => {
    const slug = title.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/[\s-]+/g, '-').replace(/(^-|-$)/g, '')
    setForm((f) => ({ ...f, title, slug: f.slug && editing ? f.slug : slug }))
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
        content: form.content,
        coverImage: form.coverImage.trim() || null,
        category: form.category.trim() || null,
        author: form.author.trim(),
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
        status: form.status,
        publishedAt: form.publishedAt || new Date().toISOString().slice(0, 10),
        seoTitle: form.seoTitle.trim() || null,
        seoDescription: form.seoDescription.trim() || null,
      },
      {
        onSuccess: () => {
          toast.success(editing ? 'Article updated' : 'Article published')
          setDialogOpen(false)
        },
        onError: (e) => toast.error('Failed to save', { description: e.message }),
      }
    )
  }

  const handleToggleStatus = (a: Article) => {
    save.mutate(
      { id: a.id, status: a.status === 'published' ? 'draft' : 'published' },
      {
        onSuccess: () => toast.success(`${a.title} ${a.status === 'published' ? 'unpublished' : 'published'}`),
        onError: (e) => toast.error('Failed', { description: e.message }),
      }
    )
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    del.mutate(deleteTarget.id, {
      onSuccess: () => { toast.success(`Deleted "${deleteTarget.title}"`); setDeleteTarget(null) },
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
            <div className="font-medium">Write blog articles for SEO + content marketing</div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Publish recipes, health tips, and stories about your products. Articles appear at{' '}
              <code className="bg-muted px-1 rounded">/blog</code> and get auto-included in the sitemap +
              Google indexing. Great for SEO and customer engagement.
            </p>
          </div>
          <Button onClick={openCreate} className="shrink-0 ml-auto">
            <Plus className="size-4" />
            New Article
          </Button>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-lg" />)}
        </div>
      ) : !articles || articles.length === 0 ? (
        <Card className="py-0">
          <CardContent className="p-10 flex flex-col items-center justify-center gap-3 text-center">
            <div className="size-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center">
              <FileText className="size-6" />
            </div>
            <div>
              <div className="font-medium">No articles yet</div>
              <p className="text-sm text-muted-foreground">Write your first article — e.g. "5 Ways to Use Sidr Honey".</p>
            </div>
            <Button onClick={openCreate}><Plus className="size-4" />New Article</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {articles
            .slice()
            .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
            .map((a) => (
              <Card key={a.id} className="py-0">
                <CardContent className="p-3 flex items-center gap-3">
                  <div className="size-14 rounded-md overflow-hidden border bg-muted shrink-0">
                    {a.coverImage ? (
                      <img src={a.coverImage} alt={a.title} className="h-full w-full object-cover" />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-muted-foreground">
                        <FileText className="size-5" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium truncate max-w-72">{a.title}</span>
                      {a.category && <Badge variant="outline">{a.category}</Badge>}
                      {a.status === 'published' ? (
                        <Badge className="bg-emerald-100 text-emerald-900 border-emerald-200">Published</Badge>
                      ) : (
                        <Badge variant="secondary">Draft</Badge>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-2 flex-wrap">
                      <code className="bg-muted px-1.5 py-0.5 rounded">/blog/{a.slug}</code>
                      <span>·</span>
                      <span>{formatShortDate(a.publishedAt)}</span>
                      <span>·</span>
                      <span>{a.author}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button variant="ghost" size="icon" onClick={() => handleToggleStatus(a)} aria-label={`Toggle ${a.title}`}>
                      {a.status === 'published' ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                    </Button>
                    {a.status === 'published' && (
                      <Button asChild variant="ghost" size="icon" aria-label={`View ${a.title}`}>
                        <a href={`/blog/${a.slug}`} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="size-4" />
                        </a>
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" onClick={() => openEdit(a)} aria-label={`Edit ${a.title}`}>
                      <Pencil className="size-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(a)} aria-label={`Delete ${a.title}`} className="text-destructive hover:text-destructive">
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
            <DialogTitle>{editing ? 'Edit Article' : 'New Article'}</DialogTitle>
            <DialogDescription>
              {editing ? 'Update this blog article.' : 'Write a new blog article. It will appear at /blog/[slug] and in the sitemap.'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="a-title">Title *</Label>
              <Input id="a-title" value={form.title} onChange={(e) => handleTitleChange(e.target.value)} placeholder="5 Ways to Use Sidr Honey" />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="a-slug">Slug *</Label>
              <div className="flex items-center gap-1.5">
                <span className="text-sm text-muted-foreground whitespace-nowrap">/blog/</span>
                <Input id="a-slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="5-ways-sidr-honey" className="flex-1" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="a-category">Category</Label>
              <Input id="a-category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Recipes / Health Tips / Stories" />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="a-excerpt">Excerpt (summary)</Label>
              <Textarea id="a-excerpt" value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} rows={2} placeholder="A one-line summary shown on the blog list + search results." />
            </div>

            <div className="sm:col-span-2">
              <ImageUpload
                label="Cover image"
                value={form.coverImage}
                onChange={(url) => setForm({ ...form, coverImage: url })}
                size="md"
                hint="Wide cover image, JPG/PNG/WebP — max 10 MB."
              />
            </div>

            {/* HTML content editor */}
            <div className="space-y-1.5 sm:col-span-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="a-content">Content (HTML)</Label>
                <div className="flex items-center gap-2">
                  <div className="flex flex-wrap gap-1">
                    {HTML_TOOLBAR.map((b) => (
                      <Button key={b.label} type="button" variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={() => setForm({ ...form, content: form.content + '\n' + b.insert })}>
                        {b.label}
                      </Button>
                    ))}
                  </div>
                  <Button type="button" variant="ghost" size="sm" className="h-7" onClick={() => setShowPreview((s) => !s)}>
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
                    [&_strong]:font-semibold [&_a]:text-primary [&_a]:underline
                    [&_img]:rounded-md [&_img]:my-3 [&_blockquote]:border-l-4 [&_blockquote]:border-primary [&_blockquote]:pl-3 [&_blockquote]:italic"
                  dangerouslySetInnerHTML={{ __html: form.content || '<p class="text-muted-foreground italic">Nothing to preview yet.</p>' }}
                />
              ) : (
                <Textarea id="a-content" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} rows={10} placeholder="<h2>Heading</h2><p>Write your article content here using HTML…</p>" className="font-mono text-xs" />
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="a-author">Author</Label>
              <Input id="a-author" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} placeholder="Your store name" />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="a-tags">Tags (comma separated)</Label>
              <Input id="a-tags" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="honey, recipe, health" />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="a-date">Published date</Label>
              <Input id="a-date" type="date" value={form.publishedAt} onChange={(e) => setForm({ ...form, publishedAt: e.target.value })} />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="a-status">Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as 'draft' | 'published' })}>
                <SelectTrigger id="a-status"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="draft">Draft (hidden)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* SEO */}
            <div className="space-y-1.5">
              <Label htmlFor="a-seo-title">SEO title (optional)</Label>
              <Input id="a-seo-title" value={form.seoTitle} onChange={(e) => setForm({ ...form, seoTitle: e.target.value })} placeholder="Overrides default browser title" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="a-seo-desc">SEO description (optional)</Label>
              <Textarea id="a-seo-desc" value={form.seoDescription} onChange={(e) => setForm({ ...form, seoDescription: e.target.value })} rows={2} placeholder="Meta description for search engines" />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={save.isPending}>
              {save.isPending ? 'Saving…' : form.status === 'published' ? 'Publish' : 'Save draft'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete article?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete <strong>{deleteTarget?.title}</strong>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-white hover:bg-destructive/90">
              {del.isPending ? 'Deleting…' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
