import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { writeAudit } from '@/lib/auth/server-permissions'

/**
 * POST /api/contact — public "Apply to sell" / contact form.
 * A prospective seller (or anyone) sends a message. It lands in the admin
 * Contact Requests inbox + we reply via WhatsApp deep link to the super admin.
 *
 * Body: { name, email, phone, whatsapp?, shopName?, cityId?, message, intent? }
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const name = String(body.name || '').trim()
    const email = String(body.email || '').trim().toLowerCase()
    const phone = String(body.phone || '').trim()
    const whatsapp = String(body.whatsapp || '').trim() || null
    const shopName = String(body.shopName || '').trim() || null
    const cityId = String(body.cityId || '').trim() || null
    const message = String(body.message || '').trim()
    const intent = String(body.intent || 'sell')

    if (!name || !email || !phone || !message) {
      return NextResponse.json({ error: 'Name, email, phone and message are required' }, { status: 400 })
    }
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
  } catch (e: any) {
    return NextResponse.json({ error: e.message || 'Failed to send message' }, { status: 500 })
  }
}
