import { prisma } from '@/lib/prisma'
import { Currency, TransactionStatus, FeeType, EntryType } from '@prisma/client'
import { WalletService } from './wallet'
import { FXService } from './fx.service'
import { NotificationService } from './notification.service'
import { generateIdempotencyKey } from '@/lib/utils'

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
  transaction?: any
  pendingTransfer?: any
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
      // Check for duplicate transaction
      const existingTx = await prisma.transaction.findUnique({
        where: { idempotencyKey },
      })

      if (existingTx) {
        return {
          success: false,
          error: 'Duplicate transaction detected',
        }
      }

      // Get sender
      const sender = await prisma.user.findUnique({
        where: { id: senderUserId },
      })

      if (!sender) {
        return { success: false, error: 'Sender not found' }
      }

      // Check KYC limits
      const limitCheck = await this.checkTransactionLimits(senderUserId, amount, fromCurrency)
      if (!limitCheck.allowed) {
        return { success: false, error: limitCheck.reason }
      }

      // Check sender balance
      const hasSufficientBalance = await WalletService.hasSufficientBalance(
        senderUserId,
        fromCurrency,
        amount
      )

      if (!hasSufficientBalance) {
        return { success: false, error: 'Insufficient balance' }
      }

      // Find recipient
      const recipient = await prisma.user.findUnique({
        where: { email: recipientEmail },
      })

      // Calculate FX conversion
      const conversion = await FXService.calculateConversion(
        fromCurrency,
        toCurrency,
        amount
      )

      // Calculate fees
      const feeCalc = await FXService.calculateFee(amount, fromCurrency, fromCurrency, toCurrency)

      // Recipient doesn't exist - create pending transfer
      if (!recipient) {
        const pendingTransfer = await this.createPendingTransfer({
          senderUserId,
          recipientEmail,
          currency: toCurrency,
          amount: conversion.toAmount,
        })

        // Debit sender's wallet
        await WalletService.updateBalance(senderUserId, fromCurrency, feeCalc.totalAmount, 'subtract')

        // Send notification
        await NotificationService.sendNotification({
          userId: senderUserId,
          type: 'PENDING_TRANSFER',
          title: 'Transfer Pending',
          message: `Transfer of ${amount} ${fromCurrency} to ${recipientEmail} is pending. They will receive it when they sign up.`,
        })

        return {
          success: true,
          pendingTransfer,
        }
      }

      // Recipient exists - process transaction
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
    } catch (error: any) {
      console.error('Transfer error:', error)
      return {
        success: false,
        error: error.message || 'Transfer failed',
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
    return await prisma.$transaction(async (tx) => {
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

    return await prisma.pendingTransfer.create({
      data: {
        senderUserId,
        recipientEmail,
        currency,
        amount,
        status: 'UNCLAIMED',
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      },
      include: {
        sender: true,
      },
    })
  }

  /**
   * Claim pending transfers when a new user signs up
   */
  static async claimPendingTransfers(userId: string, email: string) {
    const pendingTransfers = await prisma.pendingTransfer.findMany({
      where: {
        recipientEmail: email,
        status: 'UNCLAIMED',
      },
    })

    for (const pending of pendingTransfers) {
      // Credit the new user's wallet
      await WalletService.updateBalance(userId, pending.currency, parseFloat(pending.amount.toString()), 'add')

      // Mark as claimed
      await prisma.pendingTransfer.update({
        where: { id: pending.id },
        data: {
          status: 'CLAIMED',
          claimedAt: new Date(),
        },
      })

      // Notify user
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
    return await prisma.transaction.findMany({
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
    const user = await prisma.user.findUnique({
      where: { id: userId },
    })

    if (!user) {
      return { allowed: false, reason: 'User not found' }
    }

    const limits = await prisma.kYCLimit.findUnique({
      where: { kycStatus: user.kycStatus },
    })

    if (!limits) {
      return { allowed: false, reason: 'KYC limits not configured' }
    }

    // Convert to USD for limit checking (simplified)
    let amountInUSD = amount
    if (currency !== Currency.USD) {
      const conversion = await FXService.calculateConversion(currency, Currency.USD, amount)
      amountInUSD = conversion.toAmount
    }

    // Check daily limit
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const dailyTotal = await prisma.transaction.aggregate({
      where: {
        fromUserId: userId,
        createdAt: {
          gte: today,
        },
        status: TransactionStatus.COMPLETED,
      },
      _sum: {
        fromAmount: true,
      },
    })

    const dailySpent = dailyTotal._sum.fromAmount ? parseFloat(dailyTotal._sum.fromAmount.toString()) : 0

    if (dailySpent + amountInUSD > parseFloat(limits.dailyLimit.toString())) {
      return {
        allowed: false,
        reason: `Daily limit exceeded. Your daily limit is ${limits.dailyLimit} USD`,
      }
    }

    return { allowed: true }
  }

  /**
   * Get transaction by ID
   */
  static async getTransactionById(transactionId: string) {
    return await prisma.transaction.findUnique({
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
    return await prisma.transaction.findMany({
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