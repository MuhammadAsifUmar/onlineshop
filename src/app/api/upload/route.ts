import { NextRequest, NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { existsSync } from 'fs'
import path from 'path'

/**
 * POST /api/upload
 * Accepts multipart/form-data with a `file` field.
 * Saves the file to public/uploads/[timestamp]-[sanitized-filename].
 * Returns { url: "/uploads/..." } on success.
 *
 * Limits:
 *   - 10 MB max file size
 *   - Image MIME types only (image/jpeg, image/png, image/webp, image/gif, image/svg+xml)
 *
 * NOTE: This writes to the local filesystem — works in dev + on Vercel's
 * ephemeral /tmp (not persistent). For production, swap this to upload to
 * Supabase Storage (Phase 3). The component API stays the same.
 */
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get('file') as File | null
    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }

    // Validate size (10 MB)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({ error: 'File too large (max 10 MB)' }, { status: 413 })
    }

    // Validate type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: `File type "${file.type}" not allowed. Use JPG, PNG, WebP, GIF, or SVG.` },
        { status: 415 }
      )
    }

    // Sanitize filename + make unique
    const ext = path.extname(file.name).toLowerCase().slice(0, 10) || '.jpg'
    const safeName = file.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40)
    const filename = `${Date.now()}-${safeName || 'upload'}${ext}`

    // Ensure uploads dir exists
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads')
    if (!existsSync(uploadsDir)) {
      await mkdir(uploadsDir, { recursive: true })
    }

    // Write file
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    const filepath = path.join(uploadsDir, filename)
    await writeFile(filepath, buffer)

    const url = `/uploads/${filename}`
    return NextResponse.json({ url, filename, size: file.size })
  } catch (err: any) {
    return NextResponse.json(
      { error: 'Upload failed', details: err.message },
      { status: 500 }
    )
  }
}
