import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { requireSuperAdmin } from '@/lib/auth/session'
import { writeAudit } from '@/lib/auth/server-permissions'

/**
 * PUT /api/admin/shop-contact?shopId=...
 * Super admin sets the per-shop communication channel (WhatsApp/email/phone/instructions).
 *   Body: { contactWhatsapp?, contactEmail?, contactPhone?, contactInstructions? }
 * Powers the storefront "Contact this shop" button → wa.me/<whatsapp>.
 */
export async function PUT(req: NextRequest) {
  try {
    const admin = await requireSuperAdmin()
    const { searchParams } = new URL(req.url)
    const shopId = searchParams.get('shopId') || ''
    if (!shopId) return NextResponse.json({ error: 'shopId is required' }, { status: 400 })

    const shop = await db.shop.findUnique({ where: { id: shopId } })
    if (!shop) return NextResponse.json({ error: 'Shop not found' }, { status: 404 })

    const body = await req.json()
    const data: any = {}
    if (body.contactWhatsapp !== undefined) data.contactWhatsapp = String(body.contactWhatsapp).trim() || null
    if (body.contactEmail !== undefined) data.contactEmail = String(body.contactEmail).trim() || null
    if (body.contactPhone !== undefined) data.contactPhone = String(body.contactPhone).trim() || null
    if (body.contactInstructions !== undefined) data.contactInstructions = String(body.contactInstructions).trim() || null

    const before = { whatsapp: shop.contactWhatsapp, email: shop.contactEmail, phone: shop.contactPhone }
    await db.shop.update({ where: { id: shopId }, data })

    await writeAudit({
      actorId: admin.id, actorEmail: admin.email, actorRole: admin.role,
      action: 'shop.contact.update',
      targetType: 'shop', target: shopId,
      summary: `Updated contact channel for "${shop.name}"`,
      metadata: { before, after: data },
      req,
    })
    return NextResponse.json({ ok: true })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e?.status || 500 })
  }
}
