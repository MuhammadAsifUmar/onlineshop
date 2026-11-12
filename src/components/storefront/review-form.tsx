'use client'

import { useState } from 'react'
import { Star, Loader2, Send, ImagePlus, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useCreateReview } from '@/lib/queries'
import { cn } from '@/lib/utils'

type Props = {
  productId: string
  productName: string
  onSubmitted?: () => void
}

/**
 * Customer-facing review form. Shown on the product quick view.
 * Customers can rate (1-5 stars), write a title + body, and optionally
 * upload a photo. Submissions go to "pending" status for admin moderation.
 */
export function ReviewForm({ productId, productName, onSubmitted }: Props) {
  const createReview = useCreateReview()
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [title, setTitle] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [body, setBody] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  const [uploading, setUploading] = useState(false)

  const handleFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image too large (max 5 MB)')
      return
    }
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Upload failed')
        setUploading(false)
        return
      }
      setImageUrl(data.url)
      toast.success('Photo added')
    } catch (err: any) {
      toast.error('Upload failed', { description: err.message })
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (rating === 0) {
      toast.error('Please select a star rating')
      return
    }
    if (!name.trim()) {
      toast.error('Please enter your name')
      return
    }
    if (!body.trim()) {
      toast.error('Please write a short review')
      return
    }
    createReview.mutate(
      {
        productId,
        productName,
        customerName: name.trim(),
        customerEmail: email.trim(),
        rating,
        title: title.trim(),
        body: body.trim(),
        imageUrl: imageUrl || null,
      },
      {
        onSuccess: () => {
          toast.success('Review submitted!', {
            description: 'Thank you! Your review will appear once approved by the store.',
          })
          setRating(0); setTitle(''); setName(''); setEmail(''); setBody(''); setImageUrl('')
          onSubmitted?.()
        },
        onError: (err: any) => toast.error('Failed to submit', { description: err.message }),
      }
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-lg border bg-muted/30 p-4">
      <div>
        <Label className="text-sm font-medium">Your rating *</Label>
        <div className="mt-1 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
          {Array.from({ length: 5 }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setRating(i + 1)}
              onMouseEnter={() => setHover(i + 1)}
              className="p-0.5"
              aria-label={`${i + 1} star${i === 0 ? '' : 's'}`}
            >
              <Star
                className={cn(
                  'size-6 transition-colors',
                  (hover || rating) > i
                    ? 'fill-amber-400 text-amber-500'
                    : 'fill-muted text-muted-foreground'
                )}
              />
            </button>
          ))}
          {rating > 0 && (
            <span className="ml-2 text-sm text-muted-foreground">
              {rating} of 5
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label htmlFor="rv-name" className="text-sm">Your name *</Label>
          <Input id="rv-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Imran K." required />
        </div>
        <div className="space-y-1">
          <Label htmlFor="rv-email" className="text-sm">Email (optional)</Label>
          <Input id="rv-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor="rv-title" className="text-sm">Title</Label>
        <Input id="rv-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Great product!" />
      </div>

      <div className="space-y-1">
        <Label htmlFor="rv-body" className="text-sm">Your review *</Label>
        <Textarea
          id="rv-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={3}
          placeholder="Tell others about your experience with this product…"
          required
        />
      </div>

      {/* Photo upload */}
      <div className="space-y-1">
        <Label className="text-sm">Add a photo (optional)</Label>
        <div className="flex items-center gap-3">
          {imageUrl ? (
            <div className="relative size-16 rounded-md overflow-hidden border bg-muted shrink-0">
              <img src={imageUrl} alt="Review photo" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => setImageUrl('')}
                className="absolute top-0.5 right-0.5 size-5 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black/90"
                aria-label="Remove photo"
              >
                <X className="size-3" />
              </button>
            </div>
          ) : (
            <label
              htmlFor="rv-photo"
              className="size-16 rounded-md border-2 border-dashed flex flex-col items-center justify-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors bg-muted/30"
            >
              {uploading ? (
                <Loader2 className="size-5 animate-spin text-muted-foreground" />
              ) : (
                <ImagePlus className="size-5 text-muted-foreground" />
              )}
            </label>
          )}
          <p className="text-xs text-muted-foreground flex-1">
            Show other customers your purchase. JPG/PNG, max 5 MB. Photos are reviewed before publishing.
          </p>
          <input
            id="rv-photo"
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleFile(f)
              e.target.value = ''
            }}
          />
        </div>
      </div>

      <Button type="submit" disabled={createReview.isPending || uploading} className="w-full sm:w-auto">
        {createReview.isPending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        Submit review
      </Button>
    </form>
  )
}
