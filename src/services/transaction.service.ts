import { prisma } from '@/lib/prisma'
import { Currency, TransactionStatus, FeeType, EntryType } from '@prisma/client'
import type { PendingTransfer as PendingTransferModel } from '@prisma/client'
import { WalletService } from './wallet'
import { FXService } from './fx.service'
import { NotificationService } from './notification.service'
import { generateIdempotencyKey } from '@/lib/utils'

const PENDING_TRANSFER_STATUS = {
  UNCLAIMED: 'UNCLAIMED',
  CLAIMED: 'CLAIMED',
} as const

export interface TransferRequest {
  senderUserId: string
  recipientEmail: string
  fromCurrency: Currency
  toCurrency: Currency
  amount: number
  idempotencyKey?: string
}

export interface TransferResult {
  success: boolean
  transaction?: unknown
  pendingTransfer?: PendingTransferModel
  error?: string
}

export class TransactionService {
  /**
   * Process a transfer between users
   */
  static async processTransfer(request: TransferRequest): Promise<TransferResult> {
    const {
      senderUserId,
      recipientEmail,
      fromCurrency,
      toCurrency,
      amount,
      idempotencyKey = generateIdempotencyKey(),
    } = request

    try {
      await this.assertUniqueTransaction(idempotencyKey)

      const sender = await this.getUserById(senderUserId)
      if (!sender) {
        return this.createFailure('Sender not found')
      }

      const limitCheck = await this.checkTransactionLimits(senderUserId, amount, fromCurrency)
      if (!limitCheck.allowed) {
        return this.createFailure(limitCheck.reason ?? 'Transfer not allowed')
      }

      const hasBalance = await WalletService.hasSufficientBalance(senderUserId, fromCurrency, amount)
      if (!hasBalance) {
        return this.createFailure('Insufficient balance')
      }

      const recipient = await prisma.user.findUnique({
        where: { email: recipientEmail },
      })

      const conversion = await FXService.calculateConversion(fromCurrency, toCurrency, amount)
      const feeCalc = await FXService.calculateFee(amount, fromCurrency, fromCurrency, toCurrency)

      if (!recipient) {
        return this.createPendingTransferForMissingRecipient({
          senderUserId,
          recipientEmail,
          senderCurrency: fromCurrency,
          pendingCurrency: toCurrency,
          pendingAmount: conversion.toAmount,
          totalDebit: feeCalc.totalAmount,
          originalAmount: amount,
        })
      }

      const transaction = await this.executeTransaction({
        senderUserId,
        recipientUserId: recipient.id,
        fromCurrency,
        toCurrency,
        fromAmount: amount,
        toAmount: conversion.toAmount,
        fxRate: conversion.effectiveRate,
        feeAmount: feeCalc.feeAmount,
        feeCurrency: feeCalc.feeCurrency,
        feeType: feeCalc.feeType as FeeType,
        idempotencyKey,
      })

      return {
        success: true,
        transaction,
      }
    } catch (error: unknown) {
      console.error('Transfer error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Transfer failed',
      }
    }
  }

  /**
   * Execute a transaction with double-entry bookkeeping
   */
  private static async executeTransaction(params: {
    senderUserId: string
    recipientUserId: string
    fromCurrency: Currency
    toCurrency: Currency
    fromAmount: number
    toAmount: number
    fxRate: number
    feeAmount: number
    feeCurrency: Currency
    feeType: FeeType
    idempotencyKey: string
  }) {
    const {
      senderUserId,
      recipientUserId,
      fromCurrency,
      toCurrency,
      fromAmount,
      toAmount,
      fxRate,
      feeAmount,
      feeCurrency,
      feeType,
      idempotencyKey,
    } = params

    // Use Prisma transaction for atomicity
    return prisma.$transaction(async (tx) => {
      // Get sender and recipient wallets before transaction
      const senderWallet = await tx.wallet.findUnique({
        where: {
          userId_currency: {
            userId: senderUserId,
            currency: fromCurrency,
          },
        },
      })

      const recipientWallet = await tx.wallet.findUnique({
        where: {
          userId_currency: {
            userId: recipientUserId,
            currency: toCurrency,
          },
        },
      })

      if (!senderWallet || !recipientWallet) {
        throw new Error('Wallet not found')
      }

      const senderBalanceBefore = parseFloat(senderWallet.balance.toString())
      const recipientBalanceBefore = parseFloat(recipientWallet.balance.toString())

      const totalDebit = fromAmount + feeAmount

      // Check balance again within transaction
      if (senderBalanceBefore < totalDebit) {
        throw new Error('Insufficient balance')
      }

      // Create transaction record
      const transaction = await tx.transaction.create({
        data: {
          idempotencyKey,
          fromUserId: senderUserId,
          toUserId: recipientUserId,
          fromCurrency,
          toCurrency,
          fromAmount,
          toAmount,
          fxRate,
          feeAmount,
          feeCurrency,
          feeType,
          status: TransactionStatus.PROCESSING,
          description: `Transfer from sender to recipient`,
        },
      })

      // Update sender wallet (debit)
      const senderBalanceAfter = senderBalanceBefore - totalDebit
      await tx.wallet.update({
        where: {
          userId_currency: {
            userId: senderUserId,
            currency: fromCurrency,
          },
        },
        data: {
          balance: senderBalanceAfter,
        },
      })

      // Create sender ledger entry
      await tx.ledgerEntry.create({
        data: {
          transactionId: transaction.id,
          userId: senderUserId,
          currency: fromCurrency,
          entryType: EntryType.DEBIT,
          amount: totalDebit,
          balanceBefore: senderBalanceBefore,
          balanceAfter: senderBalanceAfter,
          description: `Transfer to recipient`,
        },
      })

      // Update recipient wallet (credit)
      const recipientBalanceAfter = recipientBalanceBefore + toAmount
      await tx.wallet.update({
        where: {
          userId_currency: {
            userId: recipientUserId,
            currency: toCurrency,
          },
        },
        data: {
          balance: recipientBalanceAfter,
        },
      })

      // Create recipient ledger entry
      await tx.ledgerEntry.create({
        data: {
          transactionId: transaction.id,
          userId: recipientUserId,
          currency: toCurrency,
          entryType: EntryType.CREDIT,
          amount: toAmount,
          balanceBefore: recipientBalanceBefore,
          balanceAfter: recipientBalanceAfter,
          description: `Transfer from sender`,
        },
      })

      // Mark transaction as completed
      const completedTransaction = await tx.transaction.update({
        where: { id: transaction.id },
        data: {
          status: TransactionStatus.COMPLETED,
          completedAt: new Date(),
        },
        include: {
          sender: true,
          recipient: true,
        },
      })

      // Create notifications (outside transaction for performance)
      setImmediate(async () => {
        await NotificationService.sendNotification({
          userId: senderUserId,
          type: 'TRANSFER_SENT',
          title: 'Transfer Sent',
          message: `You sent ${fromAmount} ${fromCurrency} to ${completedTransaction.recipient.name}`,
        })

        await NotificationService.sendNotification({
          userId: recipientUserId,
          type: 'TRANSFER_RECEIVED',
          title: 'Money Received',
          message: `You received ${toAmount} ${toCurrency} from ${completedTransaction.sender.name}`,
        })
      })

      return completedTransaction
    })
  }

  /**
   * Create a pending transfer for non-existent recipient
   */
  private static async createPendingTransfer(params: {
    senderUserId: string
    recipientEmail: string
    currency: Currency
    amount: number
  }) {
    const { senderUserId, recipientEmail, currency, amount } = params

    return prisma.pendingTransfer.create({
      data: {
        senderUserId,
        recipientEmail,
        currency,
        amount,
        status: PENDING_TRANSFER_STATUS.UNCLAIMED,
        expiresAt: this.getPendingTransferExpiry(),
      },
      include: {
        sender: true,
      },
    })
  }

  private static createFailure(error: string): TransferResult {
    return { success: false, error }
  }

  private static async assertUniqueTransaction(idempotencyKey: string) {
    const existingTx = await prisma.transaction.findUnique({
      where: { idempotencyKey },
    })

    if (existingTx) {
      throw new Error('Duplicate transaction detected')
    }
  }

  private static async getUserById(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
    })
  }

  private static getPendingTransferExpiry(days = 30) {
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000)
  }

  private static async createPendingTransferForMissingRecipient(params: {
    senderUserId: string
    recipientEmail: string
    senderCurrency: Currency
    pendingCurrency: Currency
    pendingAmount: number
    totalDebit: number
    originalAmount: number
  }): Promise<TransferResult> {
    const {
      senderUserId,
      recipientEmail,
      senderCurrency,
      pendingCurrency,
      pendingAmount,
      totalDebit,
      originalAmount,
    } = params

    const pendingTransfer = await prisma.$transaction(async (tx) => {
      const created = await tx.pendingTransfer.create({
        data: {
          senderUserId,
          recipientEmail,
          currency: pendingCurrency,
          amount: pendingAmount,
          status: PENDING_TRANSFER_STATUS.UNCLAIMED,
          expiresAt: this.getPendingTransferExpiry(),
        },
        include: {
          sender: true,
        },
      })

      await WalletService.updateBalance(senderUserId, senderCurrency, totalDebit, 'subtract', tx)
      return created
    })

    await NotificationService.sendNotification({
      userId: senderUserId,
      type: 'PENDING_TRANSFER',
      title: 'Transfer Pending',
      message: `Transfer of ${originalAmount} ${senderCurrency} to ${recipientEmail} is pending. They will receive it when they sign up.`,
    })

    return {
      success: true,
      pendingTransfer,
    }
  }

  /**
   * Claim pending transfers when a new user signs up
   */
  static async claimPendingTransfers(userId: string, email: string) {
    const pendingTransfers = await prisma.pendingTransfer.findMany({
      where: {
        recipientEmail: email,
        status: PENDING_TRANSFER_STATUS.UNCLAIMED,
      },
    })

    if (pendingTransfers.length === 0) {
      return []
    }

    await prisma.$transaction(async (tx) => {
      for (const pending of pendingTransfers) {
        await WalletService.updateBalance(
          userId,
          pending.currency,
          parseFloat(pending.amount.toString()),
          'add',
          tx
        )

        await tx.pendingTransfer.update({
          where: { id: pending.id },
          data: {
            status: PENDING_TRANSFER_STATUS.CLAIMED,
            claimedAt: new Date(),
          },
        })
      }
    })

    for (const pending of pendingTransfers) {
      await NotificationService.sendNotification({
        userId,
        type: 'PENDING_TRANSFER_CLAIMED',
        title: 'Money Received',
        message: `You received ${pending.amount} ${pending.currency} that was sent before you signed up`,
      })
    }

    return pendingTransfers
  }

  /**
   * Get user's transaction history
   */
  static async getUserTransactions(userId: string, limit: number = 50) {
    return prisma.transaction.findMany({
      where: {
        OR: [
          { fromUserId: userId },
          { toUserId: userId },
        ],
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        recipient: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit,
    })
  }

  /**
   * Check transaction limits based on KYC status
   */
  private static async checkTransactionLimits(
    userId: string,
    amount: number,
    currency: Currency
  ): Promise<{ allowed: boolean; reason?: string }> {
    const user = await this.getUserById(userId)

    if (!user) {
      return { allowed: false, reason: 'User not found' }
    }

    const limits = await prisma.kYCLimit.findUnique({
      where: { kycStatus: user.kycStatus },
    })

    if (!limits) {
      return { allowed: false, reason: 'KYC limits not configured' }
    }

    const requestedAmountInUSD = await this.convertToUSD(amount, currency)

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const completedTransactions = await prisma.transaction.findMany({
      where: {
        fromUserId: userId,
        createdAt: {
          gte: today,
        },
        status: TransactionStatus.COMPLETED,
      },
      select: {
        fromCurrency: true,
        fromAmount: true,
      },
    })

    const dailySpentInUSD = (
      await Promise.all(
        completedTransactions.map(async (tx) => {
          const transactionAmount = parseFloat(tx.fromAmount.toString())
          return this.convertToUSD(transactionAmount, tx.fromCurrency)
        })
      )
    ).reduce((total, value) => total + value, 0)

    if (dailySpentInUSD + requestedAmountInUSD > parseFloat(limits.dailyLimit.toString())) {
      return {
        allowed: false,
        reason: `Daily limit exceeded. Your daily limit is ${limits.dailyLimit} USD`,
      }
    }

    return { allowed: true }
  }

  private static async convertToUSD(amount: number, currency: Currency) {
    if (currency === Currency.USD) {
      return amount
    }

    const conversion = await FXService.calculateConversion(currency, Currency.USD, amount)
    return conversion.toAmount
  }

  /**
   * Get transaction by ID
   */
  static async getTransactionById(transactionId: string) {
    return prisma.transaction.findUnique({
      where: { id: transactionId },
      include: {
        sender: true,
        recipient: true,
        ledgerEntries: true,
      },
    })
  }

  /**
   * Get all transactions (admin)
   */
  static async getAllTransactions(limit: number = 100) {
    return prisma.transaction.findMany({
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        recipient: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit,
    })
  }
}