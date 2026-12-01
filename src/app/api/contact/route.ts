import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { writeAudit } from '@/lib/auth/server-permissions'
import { validate, contactSchema } from '@/lib/validation/schemas'
import { apiErrorGuard } from '@/lib/api-error'

/**
 * POST /api/contact — public "Apply to sell" / contact form.
 * A prospective seller (or anyone) sends a message. It lands in the admin
 * Contact Requests inbox + we reply via WhatsApp deep link to the super admin.
 *
 * Body: { name, email, phone, whatsapp?, shopName?, cityId?, message, intent? }
 */
export async function POST(req: NextRequest) {
  return apiErrorGuard(async () => {
    // ── Zod validation ──
    const body = validate(contactSchema, await req.json())
    const name = body.name
    const email = body.email.toLowerCase()
    const phone = body.phone
    const whatsapp = body.whatsapp || null
    const shopName = body.shopName || null
    const cityId = body.cityId || null
    const message = body.message
    const intent = body.intent || 'sell'

    if (cityId) {
      const city = await db.city.findUnique({ where: { id: cityId } })
      if (!city) return NextResponse.json({ error: 'Selected city not found' }, { status: 400 })
    }

    const cr = await db.contactRequest.create({
      data: { name, email, phone, whatsapp, shopName, cityId, message, intent },
    })

    await writeAudit({
      actorEmail: email,
      action: 'contact_request.new',
      targetType: 'contact_request',
      target: cr.id,
      summary: `New contact request from ${name} (${email}) — intent: ${intent}`,
      metadata: { name, email, phone, shopName, intent },
      req,
    })

    return NextResponse.json({ ok: true, id: cr.id }, { status: 201 })
  })
}
