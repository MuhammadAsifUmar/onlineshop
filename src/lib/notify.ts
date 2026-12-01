import 'server-only'
import { db } from '@/lib/db'

/**
 * Notification creation helper — used by API routes to create in-app
 * notifications for admins and sellers.
 *
 * Usage:
 *   await notify({ role: 'super_admin', type: 'order.new', title: 'New order', message: 'Order MM-XXX received', link: '/admin/orders' })
 *   await notify({ userId: sellerId, role: 'shop_admin', type: 'seller.approved', title: 'Approved!', message: 'Your shop is now live' })
 */

type NotifyParams = {
  userId?: string | null    // specific user (null = role-based broadcast)
  role?: string             // super_admin | shop_admin | customer | all
  type: string              // order.new | seller.approved | contact.new | stock.low | review.new | payment.received | system
  title: string
  message: string
  link?: string | null       // URL to navigate to when clicked
}

export async function notify(params: NotifyParams): Promise<void> {
  try {
    await db.notification.create({
      data: {
        userId: params.userId || null,
        role: params.role || 'all',
        type: params.type,
        title: params.title,
        message: params.message,
        link: params.link || null,
      },
    })
  } catch (e) {
    // Notification creation must never break the request it's part of.
    console.error('[notify] failed:', e)
  }
}
