import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

const normalize = (r: any) => ({
  ...r,
  createdAt: r.createdAt instanceof Date ? r.createdAt.toISOString() : String(r.createdAt),
})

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

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { productId, productName, customerName, customerEmail, rating, title, body: reviewBody, imageUrl } = body
  if (!productId || !customerName || !rating) {
    return NextResponse.json({ error: 'productId, customerName and rating are required' }, { status: 400 })
  }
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
      status: 'pending',
    },
  })
  return NextResponse.json(normalize(review), { status: 201 })
}
