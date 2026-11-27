import type { Metadata } from 'next'
import { SellerRegister } from '@/components/storefront/seller-register'

export const metadata: Metadata = {
  title: 'Sell on the marketplace — Open your store',
  description:
    'Register as a shop owner and start listing your products in minutes. Manage your own store, orders, and inventory.',
}

/**
 * /sell — public seller self-registration.
 * A new shop owner signs up + creates their store in one step. On success
 * they become a shop_admin and land in their seller dashboard at /admin.
 */
export default function SellPage() {
  return <SellerRegister />
}
