import { NextRequest, NextResponse } from 'next/server'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import { getCurrentUser } from '@/lib/auth/session'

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
    // Allow customer review photos (anyone with a customer profile) AND
    // admin/seller uploads. But block completely anonymous requests in prod.
    if (!me && process.env.NODE_ENV === 'production' && process.env.ENABLE_DEMO_MODE !== 'true') {
      return NextResponse.json({ error: 'Authentication required to upload files' }, { status: 401 })
    }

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

    // SVGs are XML text — reject anything with active scripts
    // to avoid storing malicious payloads disguised as images.
    if (file.type === 'image/svg+xml') {
      const text = buffer.toString('utf8')
      if (/<script|onload\s*=|onerror\s*=|javascript:/i.test(text)) {
        return NextResponse.json({ error: 'SVG contains active scripts — not allowed.' }, { status: 415 })
      }
    }

    const dir = path.join(process.cwd(), 'public', 'uploads')
    await mkdir(dir, { recursive: true })

    const name = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`
    await writeFile(path.join(dir, name), buffer)

    return NextResponse.json({ url: `/uploads/${name}`, fileName: name, size: file.size, kind: isImage ? 'image' : 'video' })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown upload error'
    console.error('[upload] failed:', message)
    return NextResponse.json({ error: 'Upload failed on the server. Please try again.' }, { status: 500 })
  }
}
