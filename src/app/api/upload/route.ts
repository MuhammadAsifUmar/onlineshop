import { NextRequest, NextResponse } from 'next/server'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'

export const runtime = 'nodejs'

/**
 * POST /api/upload — multipart image upload.
 *
 * Accepts a single `file` field (image/*), validates type + size, saves it to
 * `public/uploads/<uuid>.<ext>` on disk, and returns { url, fileName, size }.
 *
 * The URL is relative ("/uploads/…") so it works on any host/domain — including
 * after deployment (Vercel/Supabase migrate this to Storage with the same shape).
 *
 * Used by: admin hero banners, product/shop images, logo upload in settings,
 * blog article covers, and customer review photos.
 */

const MAX_SIZE = 10 * 1024 * 1024 // 10 MB — matches the client-side check

const ALLOWED: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/svg+xml': 'svg',
  'image/avif': 'avif',
}

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData()
    const file = form.get('file')

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    const ext = ALLOWED[file.type]
    if (!ext) {
      return NextResponse.json(
        { error: `Unsupported image type: ${file.type || 'unknown'}. Use JPG, PNG, WebP, GIF, SVG or AVIF.` },
        { status: 415 }
      )
    }

    if (file.size > MAX_SIZE) {
      return NextResponse.json(
        { error: `Image too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Max 10 MB.` },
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

    return NextResponse.json({ url: `/uploads/${name}`, fileName: name, size: file.size })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown upload error'
    console.error('[upload] failed:', message)
    return NextResponse.json({ error: 'Upload failed on the server. Please try again.' }, { status: 500 })
  }
}
