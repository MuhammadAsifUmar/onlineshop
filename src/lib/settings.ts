/**
 * Shared helpers for admin-controlled site settings.
 */

/**
 * Substitute dynamic placeholders inside admin-written tag text:
 *   {{freeThreshold}} → "Rs. 4,000" (formatted shipping-free threshold)
 *   {{whatsapp}}      → "+92 300 1234567" (the admin's WhatsApp number)
 * Keeps tag copy 100% admin-editable while numbers stay in sync with settings.
 */
export function substituteTagText(
  text: string | undefined | null,
  values: { freeThreshold?: string; whatsapp?: string }
): string {
  let out = text ?? ''
  if (values.freeThreshold !== undefined) {
    out = out.replace(/\{\{\s*freeThreshold\s*\}\}/gi, values.freeThreshold)
  }
  if (values.whatsapp !== undefined) {
    out = out.replace(/\{\{\s*whatsapp\s*\}\}/gi, values.whatsapp)
  }
  return out
}

/**
 * Normalize whatever the admin typed into a working wa.me link.
 *   "0300 1234567"      → https://wa.me/923001234567
 *   "+92 300 1234567"   → https://wa.me/923001234567
 *   "923001234567"      → https://wa.me/923001234567
 *   "https://wa.me/…"   → unchanged
 *   ""                  → ""
 */
export function toWhatsAppUrl(raw: string | undefined | null): string {
  const v = (raw || '').trim()
  if (!v) return ''
  if (/^https?:\/\//i.test(v)) return v
  const digits = v.replace(/\D/g, '')
  if (!digits) return ''
  let intl = digits
  if (intl.startsWith('0')) intl = `92${intl.slice(1)}` // local Pakistani → international
  else if (!intl.startsWith('92') && intl.length >= 10) intl = `92${intl}` // bare local number
  return `https://wa.me/${intl}`
}
