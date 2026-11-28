'use client'

import { useRef, useState } from 'react'
import { Upload, Loader2, X, Link as LinkIcon, ImageIcon, Video as VideoIcon, Plus } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

/* ========================================================================== */
/* ImageUpload — single image (existing, kept as-is)                         */
/* ========================================================================== */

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
    e.target.value = ''
  }

  return (
    <div className={cn('space-y-1.5', className)}>
      {label && <label className="text-sm font-medium">{label}</label>}
      <div className="flex items-center gap-2">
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

/* ========================================================================== */
/* VideoUpload — single video file upload (no URL pasting needed)             */
/* ========================================================================== */

type VideoProps = {
  value: string
  onChange: (url: string) => void
  label?: string
  hint?: string
}

export function VideoUpload({ value, onChange, label, hint }: VideoProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState<string>('')

  const handleFile = async (file: File) => {
    if (!file.type.startsWith('video/')) {
      toast.error('Please select a video file (MP4, WebM, MOV)')
      return
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error('Video too large (max 50 MB)')
      return
    }
    setUploading(true)
    setProgress(`Uploading ${(file.name).slice(0, 24)}…`)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Upload failed')
        setUploading(false)
        setProgress('')
        return
      }
      onChange(data.url)
      toast.success('Video uploaded')
    } catch (err: any) {
      toast.error('Upload failed', { description: err.message })
    } finally {
      setUploading(false)
      setProgress('')
    }
  }

  return (
    <div className="space-y-1.5">
      {label && <label className="text-sm font-medium">{label}</label>}
      <div className="flex items-center gap-3">
        {/* Video preview / drop zone */}
        <div
          onClick={() => !uploading && inputRef.current?.click()}
          className="relative shrink-0 size-24 rounded-md border-2 border-dashed flex items-center justify-center cursor-pointer overflow-hidden bg-muted/30 hover:border-primary/50 transition-colors"
          role="button"
          tabIndex={0}
          aria-label="Upload video — click to browse"
        >
          {uploading ? (
            <div className="flex flex-col items-center gap-1 text-muted-foreground px-1">
              <Loader2 className="size-5 animate-spin" />
              <span className="text-[10px] text-center leading-tight">{progress || 'Uploading…'}</span>
            </div>
          ) : value ? (
            <>
              <video src={value} className="h-full w-full object-cover" preload="metadata" muted />
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onChange(''); }}
                className="absolute top-0.5 right-0.5 size-5 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black/90"
                aria-label="Remove video"
              >
                <X className="size-3" />
              </button>
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="size-8 rounded-full bg-black/50 flex items-center justify-center">
                  <VideoIcon className="size-4 text-white" />
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center gap-1 text-muted-foreground px-1">
              <VideoIcon className="size-6" />
              <span className="text-[10px] leading-tight text-center">Drop / click</span>
            </div>
          )}
        </div>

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
            {uploading ? 'Uploading…' : value ? 'Replace video' : 'Upload video'}
          </Button>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="video/mp4,video/webm,video/ogg,video/quicktime,.mp4,.webm,.mov"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) handleFile(f)
            e.target.value = ''
          }}
          className="hidden"
          aria-hidden
        />
      </div>
    </div>
  )
}

/* ========================================================================== */
/* MultiImageUpload — image gallery (multiple uploads, drag-drop, reorder)   */
/* ========================================================================== */

type MultiProps = {
  value: string[]
  onChange: (urls: string[]) => void
  label?: string
  hint?: string
  max?: number
}

export function MultiImageUpload({ value, onChange, label, hint, max = 8 }: MultiProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)

  const uploadOne = async (file: File): Promise<string | null> => {
    if (!file.type.startsWith('image/')) {
      toast.error(`${file.name}: not an image`)
      return null
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error(`${file.name}: too large (max 10 MB)`)
      return null
    }
    const fd = new FormData()
    fd.append('file', file)
    const res = await fetch('/api/upload', { method: 'POST', body: fd })
    const data = await res.json()
    if (!res.ok) {
      toast.error(data.error || `Failed: ${file.name}`)
      return null
    }
    return data.url as string
  }

  const handleFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).slice(0, max - value.length)
    if (list.length === 0) return
    setUploading(true)
    const uploaded: string[] = []
    for (const f of list) {
      const url = await uploadOne(f)
      if (url) uploaded.push(url)
    }
    if (uploaded.length) {
      onChange([...value, ...uploaded].slice(0, max))
      toast.success(`${uploaded.length} image${uploaded.length === 1 ? '' : 's'} added`)
    }
    setUploading(false)
  }

  const removeAt = (idx: number) => {
    onChange(value.filter((_, i) => i !== idx))
  }
  const moveLeft = (idx: number) => {
    if (idx === 0) return
    const arr = [...value]
    ;[arr[idx - 1], arr[idx]] = [arr[idx], arr[idx - 1]]
    onChange(arr)
  }
  const moveRight = (idx: number) => {
    if (idx === value.length - 1) return
    const arr = [...value]
    ;[arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]]
    onChange(arr)
  }

  return (
    <div className="space-y-1.5">
      {label && <label className="text-sm font-medium">{label}</label>}
      <div className="flex flex-wrap items-start gap-2">
        {value.map((url, i) => (
          <div key={i} className="relative group size-20 rounded-md overflow-hidden border bg-muted shrink-0">
            <img src={url} alt={`Gallery image ${i + 1}`} className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => removeAt(i)}
              className="absolute top-0.5 right-0.5 size-5 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black/90"
              aria-label={`Remove image ${i + 1}`}
            >
              <X className="size-3" />
            </button>
            {/* Reorder arrows (appear on hover) */}
            {i > 0 && (
              <button
                type="button"
                onClick={() => moveLeft(i)}
                className="absolute left-0.5 top-1/2 -translate-y-1/2 size-5 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-[10px]"
                aria-label="Move left"
              >
                ‹
              </button>
            )}
            {i < value.length - 1 && (
              <button
                type="button"
                onClick={() => moveRight(i)}
                className="absolute right-0.5 top-1/2 -translate-y-1/2 size-5 rounded-full bg-black/60 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-[10px]"
                aria-label="Move right"
              >
                ›
              </button>
            )}
            {/* Order badge */}
            <span className="absolute bottom-0.5 left-0.5 rounded bg-black/60 text-white text-[9px] px-1 py-0.5">
              {i + 1}
            </span>
          </div>
        ))}

        {/* Add tile */}
        {value.length < max && (
          <div
            onClick={() => !uploading && inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragging(false)
              if (e.dataTransfer.files) handleFiles(e.dataTransfer.files)
            }}
            className={cn(
              'size-20 rounded-md border-2 border-dashed flex flex-col items-center justify-center cursor-pointer transition-colors bg-muted/30 shrink-0',
              dragging ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
            )}
            role="button"
            tabIndex={0}
            aria-label="Add images — click or drop"
          >
            {uploading ? (
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            ) : (
              <>
                <Plus className="size-5 text-muted-foreground" />
                <span className="text-[10px] text-muted-foreground mt-0.5">{value.length}/{max}</span>
              </>
            )}
          </div>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={(e) => {
          if (e.target.files) handleFiles(e.target.files)
          e.target.value = ''
        }}
        className="hidden"
        aria-hidden
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
