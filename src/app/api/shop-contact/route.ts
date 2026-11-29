import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

/**
 * GET /api/shop-contact?shopId=...  OR  /api/shop-contact?slug=...
 * Returns a shop's public contact channel (whatsapp/email/phone/instructions)
 * so the storefront can show a "Contact this shop" button. Only approved +
 * active shops expose contact info.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const shopId = searchParams.get('shopId')
  const slug = searchParams.get('slug')
  const shop = shopId
    ? await db.shop.findUnique({ where: { id: shopId } })
    : slug
    ? await db.shop.findUnique({ where: { slug } })
    : null
  if (!shop) return NextResponse.json({ error: 'Shop not found' }, { status: 404 })
  if (shop.status !== 'approved' || !shop.isActive) {
    return NextResponse.json({ error: 'Shop not available' }, { status: 404 })
  }
  return NextResponse.json({
    shopId: shop.id,
    name: shop.name,
    whatsapp: shop.contactWhatsapp || null,
    email: shop.contactEmail || null,
    phone: shop.contactPhone || null,
    instructions: shop.contactInstructions || null,
  })
}
