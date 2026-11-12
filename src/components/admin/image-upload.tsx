'use client'

import { useRef, useState } from 'react'
import { Upload, Loader2, X, Link as LinkIcon, ImageIcon } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

type Props = {
  /** Current image URL value */
  value: string
  /** Called when the URL changes (upload success or manual URL edit) */
  onChange: (url: string) => void
  /** Preview size */
  size?: 'sm' | 'md' | 'lg'
  /** Allow manual URL entry alongside upload (default true) */
  allowManualUrl?: boolean
  /** Label shown above the uploader */
  label?: string
  /** Hint text under the uploader */
  hint?: string
  /** className for the wrapper */
  className?: string
}

const SIZE_CLASS = {
  sm: 'size-12',
  md: 'size-20',
  lg: 'size-28',
} as const

/**
 * Reusable image uploader.
 *   - Drag-and-drop or click to browse
 *   - Uploads to /api/upload (returns a URL)
 *   - Shows a preview thumbnail
 *   - Optional manual URL entry (toggle)
 *
 * Used in admin: products, shops (logo + banner), hero slides, settings.
 * Used in customer-facing: review photo upload.
 */
export function ImageUpload({
  value,
  onChange,
  size = 'md',
  allowManualUrl = true,
  label,
  hint,
  className,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [showUrlInput, setShowUrlInput] = useState(false)

  const handleFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image too large (max 10 MB)')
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
      onChange(data.url)
      toast.success('Image uploaded')
    } catch (err: any) {
      toast.error('Upload failed', { description: err.message })
    } finally {
      setUploading(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) handleFile(file)
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
    // reset so the same file can be selected again
    e.target.value = ''
  }

  return (
    <div className={cn('space-y-1.5', className)}>
      {label && <label className="text-sm font-medium">{label}</label>}
      <div className="flex items-center gap-2">
        {/* Preview / drop zone */}
        <div
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={cn(
            'relative shrink-0 rounded-md border-2 border-dashed flex items-center justify-center cursor-pointer overflow-hidden transition-colors bg-muted/30',
            SIZE_CLASS[size],
            dragging ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
          )}
          role="button"
          tabIndex={0}
          aria-label="Upload image — click or drop a file"
        >
          {uploading ? (
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          ) : value ? (
            <>
              <img src={value} alt="Preview" className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onChange(''); }}
                className="absolute top-0.5 right-0.5 size-5 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black/90"
                aria-label="Remove image"
              >
                <X className="size-3" />
              </button>
            </>
          ) : (
            <div className="flex flex-col items-center gap-1 text-muted-foreground px-1">
              {dragging ? <Upload className="size-5 text-primary" /> : <ImageIcon className="size-5" />}
              <span className="text-[10px] leading-tight text-center hidden sm:block">Drop / click</span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-1.5 min-w-0 flex-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="w-full sm:w-auto"
          >
            <Upload className="size-3.5" />
            {uploading ? 'Uploading…' : value ? 'Replace' : 'Upload'}
          </Button>
          {allowManualUrl && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowUrlInput((s) => !s)}
              className="w-full sm:w-auto text-xs"
            >
              <LinkIcon className="size-3" />
              {showUrlInput ? 'Hide URL' : 'Or paste URL'}
            </Button>
          )}
          {showUrlInput && allowManualUrl && (
            <Input
              type="url"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder="https://images.unsplash.com/…"
              className="h-8 text-xs"
            />
          )}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          onChange={handleInputChange}
          className="hidden"
          aria-hidden
        />
      </div>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
