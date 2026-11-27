import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

/**
 * POST /api/discounts/validate
 * Body: { code: string, subtotal: number }
 * Validates a discount code against: active, min order, usage limit, expiry.
 * Returns the discount amount (or 0 if not applicable) + details.
 */
export async function POST(req: NextRequest) {
  const body = await req.json()
  const { code, subtotal } = body
  if (!code || subtotal === undefined) {
    return NextResponse.json({ error: 'code and subtotal are required' }, { status: 400 })
  }

  const discount = await db.discount.findUnique({
    where: { code: code.toUpperCase().trim() },
  })

  if (!discount) {
    return NextResponse.json({ valid: false, error: 'Invalid coupon code.' }, { status: 404 })
  }

  if (!discount.isActive) {
    return NextResponse.json({ valid: false, error: 'This coupon is not active.' }, { status: 400 })
  }

  if (discount.startsAt && new Date(discount.startsAt) > new Date()) {
    return NextResponse.json({ valid: false, error: 'This coupon is not active yet.' }, { status: 400 })
  }

  if (discount.endsAt && new Date(discount.endsAt) < new Date()) {
    return NextResponse.json({ valid: false, error: 'This coupon has expired.' }, { status: 400 })
  }

  if (discount.usageLimit && discount.usedCount >= discount.usageLimit) {
    return NextResponse.json({ valid: false, error: 'This coupon has reached its usage limit.' }, { status: 400 })
  }

  if (subtotal < discount.minOrder) {
    return NextResponse.json(
      {
        valid: false,
        error: `This coupon requires a minimum order of Rs. ${discount.minOrder.toLocaleString()}.`,
      },
      { status: 400 }
    )
  }

  // Calculate the discount amount
  let amount = 0
  if (discount.type === 'percent') {
    amount = (subtotal * discount.value) / 100
    // Cap the discount if maxDiscount is set
    if (discount.maxDiscount && amount > discount.maxDiscount) {
      amount = discount.maxDiscount
    }
  } else {
    // flat
    amount = discount.value
    // Don't discount more than the subtotal
    if (amount > subtotal) amount = subtotal
  }

  amount = Math.round(amount)

  return NextResponse.json({
    valid: true,
    code: discount.code,
    type: discount.type,
    value: discount.value,
    maxDiscount: discount.maxDiscount,
    amount,
    description: discount.description,
  })
}
