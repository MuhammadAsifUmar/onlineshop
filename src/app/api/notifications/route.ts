import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getCurrentUser, getCurrentShop, AuthError } from '@/lib/auth/session'
import { apiErrorGuard } from '@/lib/api-error'

/**
 * GET /api/notifications — list notifications for the current user.
 *   super_admin → all notifications for role=super_admin or role=all
 *   shop_admin  → notifications for their userId + role=shop_admin + role=all
 *   customer    → notifications for their userId + role=customer + role=all
 *   anonymous   → 401
 *
 * Query: ?unreadOnly=true → only unread
 */
export async function GET(req: NextRequest) {
  return apiErrorGuard(async () => {
    const me = await getCurrentUser()
    if (!me) throw new AuthError('Authentication required', 401)

    const { searchParams } = new URL(req.url)
    const unreadOnly = searchParams.get('unreadOnly') === 'true'
    const limit = Math.min(Number(searchParams.get('limit') || '20'), 50)

    const where: any = {
      AND: [
        { isRead: unreadOnly ? false : undefined },
        {
          OR: [
            { userId: me.id },
            { role: me.role },
            { role: 'all' },
          ],
        },
      ],
    }
    // Remove undefined isRead
    if (!unreadOnly) delete where.AND[0].isRead

    const notifications = await db.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
    })

    const unreadCount = await db.notification.count({
      where: {
        OR: [{ userId: me.id }, { role: me.role }, { role: 'all' }],
        isRead: false,
      },
    })

    return NextResponse.json({
      notifications: notifications.map((n) => ({
        ...n,
        createdAt: n.createdAt.toISOString(),
      })),
      unreadCount,
    })
  })
}

/**
 * PUT /api/notifications — mark notifications as read.
 * Body: { id?: string, all?: boolean }
 *   id  → mark a specific notification as read
 *   all → mark all unread notifications as read
 */
export async function PUT(req: NextRequest) {
  return apiErrorGuard(async () => {
    const me = await getCurrentUser()
    if (!me) throw new AuthError('Authentication required', 401)

    const body = await req.json()

    if (body.all) {
      await db.notification.updateMany({
        where: {
          OR: [{ userId: me.id }, { role: me.role }, { role: 'all' }],
          isRead: false,
        },
        data: { isRead: true },
      })
      return NextResponse.json({ ok: true, marked: 'all' })
    }

    if (body.id) {
      // Verify the notification belongs to this user before marking read.
      const notif = await db.notification.findUnique({ where: { id: body.id } })
      if (!notif) return NextResponse.json({ error: 'Notification not found' }, { status: 404 })
      if (notif.userId && notif.userId !== me.id && me.role !== 'super_admin') {
        throw new AuthError('Not authorized', 403)
      }
      await db.notification.update({
        where: { id: body.id },
        data: { isRead: true },
      })
      return NextResponse.json({ ok: true })
    }

    return NextResponse.json({ error: 'Provide id or all' }, { status: 400 })
  })
}
