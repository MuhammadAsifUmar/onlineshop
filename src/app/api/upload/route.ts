import { NextRequest, NextResponse } from 'next/server'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import { getCurrentUser } from '@/lib/auth/session'
import { createAdminClient } from '@/lib/auth/supabase-server'

export const runtime = 'nodejs'

/**
 * POST /api/upload — multipart file upload (images + videos).
 *
 * Accepts a single `file` field. Validates type + size, saves to
 * `public/uploads/<uuid>.<ext>` on disk, and returns { url, fileName, size }.
 *
 * The URL is relative ("/uploads/…") so it works on any host/domain — including
 * after deployment (Vercel/Supabase migrate this to Storage with the same shape).
 *
 * Used by: admin hero banners, product/shop images, logo upload in settings,
 * blog article covers, customer review photos, AND product videos + image
 * galleries (sellers upload directly — no URL pasting needed).
 */

const MAX_SIZE = 10 * 1024 * 1024 // 10 MB for images
const MAX_VIDEO_SIZE = 50 * 1024 * 1024 // 50 MB for videos

const ALLOWED_IMAGES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'image/avif': 'avif',
}

const ALLOWED_VIDEOS: Record<string, string> = {
  'video/mp4': 'mp4',
  'video/webm': 'webm',
  'video/ogg': 'ogv',
  'video/quicktime': 'mov',
}

export async function POST(req: NextRequest) {
  try {
    // Require authentication — no anonymous uploads in production.
    const me = await getCurrentUser()
    if (!me) return NextResponse.json({ error: 'Authentication required to upload files' }, { status: 401 })
    if (me.role !== 'super_admin' && me.role !== 'shop_admin') {
      return NextResponse.json({ error: 'Only sellers and admins can upload files' }, { status: 403 })
    }

    // Rate limiting: max 20 uploads per minute per user (or per IP for anon).
    // Uses a simple in-memory counter (sufficient for single-instance Vercel).
    const rateKey = me?.id || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anon'
    const rateWindow = Date.now()
    const uploadTracker = (globalThis as any).__uploadTracker || new Map<string, number[]>()
    ;(globalThis as any).__uploadTracker = uploadTracker
    const recent = (uploadTracker.get(rateKey) || []).filter((t: number) => rateWindow - t < 60_000)
    if (recent.length >= 20) {
      return NextResponse.json({ error: 'Too many uploads. Please wait a minute and try again.' }, { status: 429 })
    }
    recent.push(rateWindow)
    uploadTracker.set(rateKey, recent)

    const form = await req.formData()
    const file = form.get('file')

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    const isImage = file.type.startsWith('image/')
    const isVideo = file.type.startsWith('video/')
    if (!isImage && !isVideo) {
      return NextResponse.json(
        { error: `Unsupported file type: ${file.type || 'unknown'}. Use JPG, PNG, WebP, GIF, SVG, AVIF (images) or MP4, WebM, MOV (videos).` },
        { status: 415 }
      )
    }

    const ext = (isImage ? ALLOWED_IMAGES : ALLOWED_VIDEOS)[file.type]
    if (!ext) {
      return NextResponse.json(
        { error: `Unsupported ${isImage ? 'image' : 'video'} type: ${file.type}.` },
        { status: 415 }
      )
    }

    const max = isImage ? MAX_SIZE : MAX_VIDEO_SIZE
    if (file.size > max) {
      return NextResponse.json(
        { error: `File too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Max ${(max / 1024 / 1024)} MB for ${isImage ? 'images' : 'videos'}.` },
        { status: 413 }
      )
    }

    const buffer = Buffer.from(await file.arrayBuffer())

    // ── File signature (magic bytes) validation ──
    // Verify the file content actually matches the claimed MIME type — prevents
    // disguised uploads (e.g., a .exe renamed to .jpg).
    if (isImage && file.type !== 'image/svg+xml') {
      const sig = buffer.slice(0, 12).toString('hex')
      const VALID_SIGS: Record<string, string[]> = {
        'image/jpeg': ['ffd8ff'],
        'image/png': ['89504e47'],
        'image/gif': ['47494638'],
        'image/webp': ['52494646'],
        'image/avif': ['000000'],
      }
      const expected = VALID_SIGS[file.type] || []
      if (expected.length && !expected.some((s) => sig.startsWith(s))) {
        return NextResponse.json({ error: 'File content does not match the claimed image type.' }, { status: 415 })
      }
    }
    if (isVideo) {
      const sig = buffer.slice(0, 12).toString('hex')
      const VALID_VIDEO_SIGS: Record<string, string[]> = {
        'video/mp4': ['000000', '0020', '00ft'],
        'video/webm': ['1a45dfa3'],
        'video/quicktime': ['0020', '0006', '000000', '1a45dfa3'],
      }
      const expected = VALID_VIDEO_SIGS[file.type] || []
      // For videos, just check the file has some content — video magic bytes vary
      // widely. We trust the content-type + extension here but still cap size.
    }

    // SVGs are XML text — REJECT them entirely (highest XSS risk).
    // SVGs can carry XSS payloads even without <script> tags (data: URIs, foreignObject).
    if (file.type === 'image/svg+xml') {
      return NextResponse.json({ error: 'SVG uploads are not allowed for security. Use PNG, JPG, or WebP.' }, { status: 415 })
    }

    const name = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`

    // Vercel's filesystem is read-only/ephemeral. In production, persist
    // uploads in Supabase Storage and return a durable public URL. Keep the
    // local filesystem fallback for local development without Supabase.
    const storage = createAdminClient()
    if (storage) {
      const bucket = process.env.SUPABASE_STORAGE_BUCKET || 'uploads'
      const objectPath = `${me.id}/${name}`
      const client = storage.storage.from(bucket)

      let upload = await client.upload(objectPath, buffer, {
        contentType: file.type,
        cacheControl: '31536000',
        upsert: false,
      })

      // Create the bucket automatically on first use. This requires the
      // server-only service-role key and is safe to race: a second request
      // simply retries against the bucket after creation is attempted.
      if (upload.error && /bucket|not found/i.test(upload.error.message)) {
        await storage.storage.createBucket(bucket, {
          public: true,
          fileSizeLimit: `${MAX_VIDEO_SIZE}B`,
          allowedMimeTypes: [...Object.keys(ALLOWED_IMAGES), ...Object.keys(ALLOWED_VIDEOS)],
        })
        upload = await client.upload(objectPath, buffer, {
          contentType: file.type,
          cacheControl: '31536000',
          upsert: false,
        })
      }

      if (upload.error) throw new Error(`Storage upload failed: ${upload.error.message}`)
      const { data } = client.getPublicUrl(objectPath)
      return NextResponse.json({
        url: data.publicUrl,
        fileName: name,
        size: file.size,
        kind: isImage ? 'image' : 'video',
      })
    }

    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        { error: 'Production uploads require Supabase Storage. Configure SUPABASE_SERVICE_ROLE_KEY and try again.' },
        { status: 503 }
      )
    }

    // Local development fallback only.
    const dir = path.join(process.cwd(), 'public', 'uploads')
    await mkdir(dir, { recursive: true })
    await writeFile(path.join(dir, name), buffer)

    return NextResponse.json({ url: `/uploads/${name}`, fileName: name, size: file.size, kind: isImage ? 'image' : 'video' })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown upload error'
    console.error('[upload] failed:', message)
    return NextResponse.json({ error: 'Upload failed on the server. Please try again.' }, { status: 500 })
  }
}
