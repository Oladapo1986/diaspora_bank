import { prisma } from '@/lib/prisma'

export interface NotificationParams {
  userId: string
  type: string
  title: string
  message: string
}

export class NotificationService {
  /**
   * Send a notification to a user
   */
  static async sendNotification(params: NotificationParams) {
    const { userId, type, title, message } = params

    try {
      const notification = await prisma.notification.create({
        data: {
          userId,
          type,
          title,
          message,
          isRead: false,
        },
      })

      // In production, you would also send:
      // - Email notification via SendGrid, AWS SES, etc.
      // - Push notification via Firebase, OneSignal, etc.
      // - SMS via Twilio

      return notification
    } catch (error) {
      console.error('Failed to send notification:', error)
      // Don't throw error - notifications shouldn't break the flow
      return null
    }
  }

  /**
   * Get user notifications
   */
  static async getUserNotifications(userId: string, limit: number = 20) {
    return prisma.notification.findMany({
      where: { userId },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit,
    })
  }

  /**
   * Get unread count
   */
  static async getUnreadCount(userId: string): Promise<number> {
    return prisma.notification.count({
      where: {
        userId,
        isRead: false,
      },
    })
  }

  /**
   * Check notification ownership
   */
  static async belongsToUser(notificationId: string, userId: string) {
    const notification = await prisma.notification.findUnique({
      where: { id: notificationId },
      select: { userId: true },
    })

    return notification?.userId === userId
  }

  /**
   * Mark notification as read
   */
  static async markAsRead(notificationId: string) {
    return prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true },
    })
  }

  /**
   * Mark all notifications as read
   */
  static async markAllAsRead(userId: string) {
    return prisma.notification.updateMany({
      where: {
        userId,
        isRead: false,
      },
      data: {
        isRead: true,
      },
    })
  }

  /**
   * Delete notification
   */
  static async deleteNotification(notificationId: string) {
    return prisma.notification.delete({
      where: { id: notificationId },
    })
  }

  /**
   * Send welcome notification
   */
  static async sendWelcomeNotification(userId: string, userName: string) {
    return this.sendNotification({
      userId,
      type: 'WELCOME',
      title: 'Welcome to Diaspora Bank!',
      message: `Hi ${userName}, your account has been created successfully. Start sending money with low fees today!`,
    })
  }

  /**
   * Send KYC update notification
   */
  static async sendKYCUpdateNotification(userId: string, newStatus: string) {
    const messages: Record<string, string> = {
      BASIC: 'Your KYC status has been upgraded to Basic. You can now send up to $1,000 per day.',
      FULLY_VERIFIED: 'Congratulations! Your KYC status is now Fully Verified. You can send up to $50,000 per day.',
    }

    const message = messages[newStatus]

    if (!message) {
      return null
    }

    return this.sendNotification({
      userId,
      type: 'KYC_UPDATE',
      title: 'KYC Status Updated',
      message,
    })
  }
}