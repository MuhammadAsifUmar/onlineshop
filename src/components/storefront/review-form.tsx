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
 * Customer-facing review form. Customers can rate (1-5 stars), write a title
 * + body, and upload up to 5 photos (reviewer photos — shown on the storefront
 * once the review is approved). Submissions go to "pending" for moderation.
 */
export function ReviewForm({ productId, productName, onSubmitted }: Props) {
  const createReview = useCreateReview()
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [title, setTitle] = useState('')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [body, setBody] = useState('')
  const [images, setImages] = useState<string[]>([])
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
    if (images.length >= 5) {
      toast.error('You can upload up to 5 photos')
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
      setImages((arr) => [...arr, data.url])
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
        imageUrl: images[0] || null,
        images,
      } as any,
      {
        onSuccess: () => {
          toast.success('Review submitted!', {
            description: 'Thank you! Your review will appear once approved by the store.',
          })
          setRating(0); setTitle(''); setName(''); setEmail(''); setBody(''); setImages([])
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
            <span className="ml-2 text-sm text-muted-foreground">{rating} of 5</span>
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

      {/* Reviewer photos — up to 5 */}
      <div className="space-y-1">
        <Label className="text-sm">Add photos (optional, up to 5)</Label>
        <div className="flex flex-wrap items-center gap-2">
          {images.map((url, i) => (
            <div key={i} className="relative size-16 rounded-md overflow-hidden border bg-muted shrink-0">
              <img src={url} alt={`Review photo ${i + 1}`} className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => setImages((arr) => arr.filter((_, idx) => idx !== i))}
                className="absolute top-0.5 right-0.5 size-5 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black/90"
                aria-label={`Remove photo ${i + 1}`}
              >
                <X className="size-3" />
              </button>
            </div>
          ))}
          {images.length < 5 && (
            <label
              htmlFor="rv-photo"
              className="size-16 rounded-md border-2 border-dashed flex flex-col items-center justify-center cursor-pointer hover:border-primary hover:bg-primary/5 transition-colors bg-muted/30"
            >
              {uploading ? <Loader2 className="size-5 animate-spin text-muted-foreground" /> : <ImagePlus className="size-5 text-muted-foreground" />}
            </label>
          )}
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
        <p className="text-xs text-muted-foreground">Show other customers your purchase. JPG/PNG, max 5 MB each. Photos are reviewed before publishing.</p>
      </div>

      <Button type="submit" disabled={createReview.isPending || uploading} className="w-full sm:w-auto">
        {createReview.isPending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        Submit review
      </Button>
    </form>
  )
}
