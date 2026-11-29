import type { Metadata } from 'next'
import { ContactSellerForm } from '@/components/storefront/contact-seller-form'

export const metadata: Metadata = {
  title: 'Apply to sell — Contact the platform owner',
  description: 'Want to open a shop? Send a message to the platform owner and apply to sell on the marketplace.',
}

/** /contact — public form. The message lands in the super admin's inbox + they reply on WhatsApp. */
export default function ContactPage() {
  return <ContactSellerForm />
}
