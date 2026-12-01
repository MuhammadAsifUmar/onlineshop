import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { validate, reviewSchema } from '@/lib/validation/schemas'
import { apiErrorGuard } from '@/lib/api-error'

const normalize = (r: any) => {
  let images: string[] = []
  try { images = JSON.parse(r.images || '[]') } catch { images = [] }
  return {
    ...r,
    images,
    createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : String(r.createdAt),
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')
  const productId = searchParams.get('productId')
  const where: any = {}
  if (status && status !== 'all') where.status = status
  if (productId) where.productId = productId
  const reviews = await db.review.findMany({
    where,
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json(reviews.map(normalize))
}

/**
 * POST /api/reviews — customer submits a product review (goes to pending).
 * Body: { productId, productName, customerName, customerEmail, rating, title?, body?, imageUrl?, images? }
 *   `images` is an array of up to 5 photo URLs the customer uploaded (reviewer photos).
 */
export async function POST(req: NextRequest) {
  return apiErrorGuard(async () => {
    // ── Zod validation ──
    const body = validate(reviewSchema, await req.json())
    const { productId, productName, customerName, customerEmail, rating, title, body: reviewBody, imageUrl, images } = body
    // sanitize reviewer photo URLs (max 5, must be local paths)
    const imgs: string[] = Array.isArray(images)
      ? images.filter((u: string) => typeof u === 'string' && u.startsWith('/')).slice(0, 5)
      : []
    const review = await db.review.create({
    data: {
      productId,
      productName: productName || '',
      customerName,
      customerEmail: customerEmail || '',
      rating: Math.max(1, Math.min(5, Number(rating))),
      title: title || '',
      body: reviewBody || '',
      imageUrl: imageUrl || null,
      images: JSON.stringify(imgs),
      status: 'pending',
    },
  })
  return NextResponse.json(normalize(review), { status: 201 })
  })
}
