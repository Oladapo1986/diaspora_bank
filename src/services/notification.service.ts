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
    return await prisma.notification.findMany({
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
    return await prisma.notification.count({
      where: {
        userId,
        isRead: false,
      },
    })
  }

  /**
   * Mark notification as read
   */
  static async markAsRead(notificationId: string) {
    return await prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true },
    })
  }

  /**
   * Mark all notifications as read
   */
  static async markAllAsRead(userId: string) {
    return await prisma.notification.updateMany({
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
    return await prisma.notification.delete({
      where: { id: notificationId },
    })
  }

  /**
   * Send welcome notification
   */
  static async sendWelcomeNotification(userId: string, userName: string) {
    return await this.sendNotification({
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
    let message = ''
    
    if (newStatus === 'BASIC') {
      message = 'Your KYC status has been upgraded to Basic. You can now send up to $1,000 per day.'
    } else if (newStatus === 'FULLY_VERIFIED') {
      message = 'Congratulations! Your KYC status is now Fully Verified. You can send up to $50,000 per day.'
    }

    return await this.sendNotification({
      userId,
      type: 'KYC_UPDATE',
      title: 'KYC Status Updated',
      message,
    })
  }
}