// app/api/notifications/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { NotificationService } from '@/services/notification.service'
import { getAuthenticatedUser } from '@/lib/auth'
import {
  unauthorized,
  forbidden,
  badRequest,
  internalServerError,
} from '@/lib/response'

export async function GET() {
  try {
    const user = await getAuthenticatedUser()
    if (!user) return unauthorized()

    const notifications = await NotificationService.getUserNotifications(user.id)
    const unreadCount   = notifications.filter((n) => !n.isRead).length

    return NextResponse.json({ notifications, unreadCount })
  } catch (error) {
    console.error('Notifications fetch failed:', { error })
    return internalServerError()
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser()
    if (!user) return unauthorized()

    const body = await request.json()

    if (body.markAllRead === true) {
      await NotificationService.markAllAsRead(user.id)
      return NextResponse.json({ success: true })
    }

    const { notificationId } = body

    if (typeof notificationId !== 'string' || !notificationId) {
      return badRequest('notificationId must be a non-empty string')
    }

    const owned = await NotificationService.belongsToUser(notificationId, user.id)
    if (!owned) return forbidden()

    await NotificationService.markAsRead(notificationId)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Notification update failed:', { error })
    return internalServerError()
  }
}