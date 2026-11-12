'use client'

import { useState } from 'react'
import { Star, Check, X, Trash2, Reply, Search } from 'lucide-react'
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
import { useReviews, useSaveReview, useDeleteReview } from '@/lib/queries'
import { formatShortDate } from '@/lib/api'
import type { Review } from '@/lib/types'

const STATUS_BADGE: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-900 border-amber-200',
  approved: 'bg-emerald-100 text-emerald-900 border-emerald-200',
  rejected: 'bg-rose-100 text-rose-900 border-rose-200',
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          className={`size-3.5 ${i < rating ? 'fill-amber-400 text-amber-500' : 'fill-muted text-muted'}`}
        />
      ))}
    </span>
  )
}

export function ReviewsManager() {
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [replyTarget, setReplyTarget] = useState<Review | null>(null)
  const [replyText, setReplyText] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<Review | null>(null)

  const { data: reviews, isLoading } = useReviews(statusFilter !== 'all' ? { status: statusFilter } : undefined)
  const save = useSaveReview()
  const del = useDeleteReview()

  const filtered = (reviews ?? []).filter(
    (r) =>
      !search ||
      r.productName.toLowerCase().includes(search.toLowerCase()) ||
      r.customerName.toLowerCase().includes(search.toLowerCase()) ||
      r.title.toLowerCase().includes(search.toLowerCase())
  )

  const counts = (reviews ?? []).reduce(
    (acc, r) => { acc[r.status] = (acc[r.status] || 0) + 1; return acc },
    { pending: 0, approved: 0, rejected: 0 } as Record<string, number>
  )

  const handleApprove = (r: Review) => {
    save.mutate({ id: r.id, status: 'approved' }, {
      onSuccess: () => toast.success(`Approved review by ${r.customerName}`),
      onError: (e) => toast.error('Failed', { description: e.message }),
    })
  }

  const handleReject = (r: Review) => {
    save.mutate({ id: r.id, status: 'rejected' }, {
      onSuccess: () => toast.success(`Rejected review by ${r.customerName}`),
      onError: (e) => toast.error('Failed', { description: e.message }),
    })
  }

  const openReply = (r: Review) => {
    setReplyTarget(r)
    setReplyText(r.adminReply ?? '')
  }

  const handleSaveReply = () => {
    if (!replyTarget) return
    save.mutate({ id: replyTarget.id, adminReply: replyText.trim() || null }, {
      onSuccess: () => {
        toast.success('Reply saved')
        setReplyTarget(null)
        setReplyText('')
      },
      onError: (e) => toast.error('Failed', { description: e.message }),
    })
  }

  const handleDelete = () => {
    if (!deleteTarget) return
    del.mutate(deleteTarget.id, {
      onSuccess: () => { toast.success('Review deleted'); setDeleteTarget(null) },
      onError: (e) => toast.error('Failed', { description: e.message }),
    })
  }

  return (
    <div className="space-y-4">
      {/* Stat pills */}
      <div className="flex flex-wrap gap-2.5">
        {[
          { key: 'all', label: 'All', count: reviews?.length ?? 0, cls: 'bg-muted text-foreground border' },
          { key: 'pending', label: 'Pending', count: counts.pending, cls: STATUS_BADGE.pending },
          { key: 'approved', label: 'Approved', count: counts.approved, cls: STATUS_BADGE.approved },
          { key: 'rejected', label: 'Rejected', count: counts.rejected, cls: STATUS_BADGE.rejected },
        ].map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => setStatusFilter(s.key)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-md border text-sm ${s.cls} ${statusFilter === s.key ? 'ring-2 ring-ring' : 'hover:opacity-80'}`}
          >
            <span className="font-medium">{s.label}</span>
            <span className="font-semibold tabular-nums">{s.count}</span>
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative max-w-xs">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          placeholder="Search reviews…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
          aria-label="Search reviews"
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 w-full rounded-lg" />)}
        </div>
      ) : filtered.length === 0 ? (
        <Card className="py-0">
          <CardContent className="p-10 flex flex-col items-center justify-center gap-3 text-center">
            <div className="size-12 rounded-full bg-muted text-muted-foreground flex items-center justify-center">
              <Star className="size-6" />
            </div>
            <div>
              <div className="font-medium">No reviews found</div>
              <p className="text-sm text-muted-foreground">
                {statusFilter !== 'all' || search ? 'Try a different filter.' : 'Customer reviews will appear here once submitted.'}
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <Card key={r.id} className="py-0">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="size-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-medium shrink-0">
                    {r.customerName.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium">{r.customerName}</span>
                      <Stars rating={r.rating} />
                      <Badge className={STATUS_BADGE[r.status]}>
                        {r.status.charAt(0).toUpperCase() + r.status.slice(1)}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{formatShortDate(r.createdAt)}</span>
                    </div>
                    <div className="text-sm text-muted-foreground mt-0.5">
                      on <span className="text-foreground font-medium">{r.productName || r.productId}</span>
                    </div>
                    {r.title && <div className="font-medium text-sm mt-2">{r.title}</div>}
                    {r.body && <p className="text-sm mt-1 text-muted-foreground">{r.body}</p>}
                    {r.imageUrl && (
                      <div className="mt-2 size-20 rounded-md overflow-hidden border bg-muted">
                        <img src={r.imageUrl} alt="Customer review photo" className="h-full w-full object-cover" />
                      </div>
                    )}
                    {r.adminReply && (
                      <div className="mt-3 rounded-md border bg-muted/40 p-2.5 text-sm">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground mb-0.5">
                          <Reply className="size-3" /> Store reply
                        </div>
                        <p className="text-foreground">{r.adminReply}</p>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    {r.status !== 'approved' && (
                      <Button variant="outline" size="sm" onClick={() => handleApprove(r)} disabled={save.isPending}>
                        <Check className="size-3.5 text-emerald-600" /> Approve
                      </Button>
                    )}
                    {r.status !== 'rejected' && (
                      <Button variant="outline" size="sm" onClick={() => handleReject(r)} disabled={save.isPending}>
                        <X className="size-3.5 text-rose-600" /> Reject
                      </Button>
                    )}
                    <Button variant="ghost" size="sm" onClick={() => openReply(r)}>
                      <Reply className="size-3.5" /> Reply
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(r)} className="text-destructive hover:text-destructive">
                      <Trash2 className="size-3.5" /> Delete
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Reply dialog */}
      <Dialog open={!!replyTarget} onOpenChange={(o) => !o && setReplyTarget(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Reply to review</DialogTitle>
            <DialogDescription>
              Your reply will be shown publicly under this customer review.
            </DialogDescription>
          </DialogHeader>
          {replyTarget && (
            <div className="rounded-md border p-3 text-sm bg-muted/40">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-medium">{replyTarget.customerName}</span>
                <Stars rating={replyTarget.rating} />
              </div>
              {replyTarget.title && <div className="font-medium">{replyTarget.title}</div>}
              <p className="text-muted-foreground">{replyTarget.body}</p>
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="reply-text">Your reply</Label>
            <Textarea
              id="reply-text"
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              rows={4}
              placeholder="Thank you for your feedback! We're glad you liked…"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReplyTarget(null)}>Cancel</Button>
            <Button onClick={handleSaveReply} disabled={save.isPending}>
              {save.isPending ? 'Saving…' : 'Save reply'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete review?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the review by <strong>{deleteTarget?.customerName}</strong>.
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
