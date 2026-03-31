// lib/provision-user.ts
import { prisma } from '@/lib/prisma'
import { WalletService } from '@/services/wallet'
import { NotificationService } from '@/services/notification.service'
import { TransactionService } from '@/services/transaction.service'
import { KYCStatus, UserRole } from '@prisma/client'

function buildDisplayName(firstName?: string, lastName?: string): string {
  return `${firstName?.trim() ?? ''} ${lastName?.trim() ?? ''}`.trim() || 'User'
}

export async function provisionNewUser(
  clerkId:      string,
  email:        string,
  firstName?:   string,
  lastName?:    string,
): Promise<void> {
  const name = buildDisplayName(firstName, lastName)

  const user = await prisma.user.create({
    data: {
      clerkId,
      email,
      name,
      kycStatus: KYCStatus.UNVERIFIED,
      role:      UserRole.USER,
    },
  })

  await Promise.all([
    WalletService.createUserWallets(user.id),
    TransactionService.claimPendingTransfers(user.id, email),
  ])

  await NotificationService.sendWelcomeNotification(user.id, name)
}