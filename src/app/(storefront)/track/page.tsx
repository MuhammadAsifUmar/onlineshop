import type { Metadata } from 'next'
import { TrackOrderPage } from '@/components/storefront/track-order-page'

export const metadata: Metadata = {
  title: 'Track your order',
  description: 'Track your order by order number, phone, or email. Signed in? Your orders load automatically.',
}

/**
 * /track — unified order tracking.
 *   - Signed-in customers see their orders automatically (looked up by phone/email).
 *   - Guests can enter: order number, OR phone number, OR email — any one works.
 */
export default function TrackPage() {
  return <TrackOrderPage />
}
