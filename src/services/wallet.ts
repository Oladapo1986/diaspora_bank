import { prisma } from '@/lib/prisma'
import { Currency, Prisma } from '@prisma/client'

export class WalletService {
  /**
   * Get all wallets for a user
   */
  static async getUserWallets(userId: string) {
    return prisma.wallet.findMany({
      where: { userId },
      orderBy: { currency: 'asc' },
    })
  }

  /**
   * Get a specific wallet
   */
  static async getWallet(userId: string, currency: Currency) {
    return prisma.wallet.findUnique({
      where: {
        userId_currency: {
          userId,
          currency,
        },
      },
    })
  }

  /**
   * Get wallet balance
   */
  static async getBalance(userId: string, currency: Currency): Promise<number> {
    const wallet = await this.getWallet(userId, currency)
    return wallet ? parseFloat(wallet.balance.toString()) : 0
  }

  /**
   * Create wallets for a new user (all currencies)
   */
  static async createUserWallets(userId: string) {
    const currencies = Object.values(Currency)

    return Promise.all(
      currencies.map((currency) =>
        prisma.wallet.create({
          data: {
            userId,
            currency,
            balance: 0,
          },
        })
      )
    )
  }

  /**
   * Update wallet balance (internal use only)
   * Should only be called within a transaction
   */
  static async updateBalance(
    userId: string,
    currency: Currency,
    amount: number,
    operation: 'add' | 'subtract',
    tx?: Prisma.TransactionClient
  ) {
    const client = tx ?? prisma
    const wallet = await client.wallet.findUnique({
      where: {
        userId_currency: {
          userId,
          currency,
        },
      },
    })

    if (!wallet) {
      throw new Error(`Wallet not found for user ${userId} and currency ${currency}`)
    }

    const currentBalance = parseFloat(wallet.balance.toString())
    const newBalance = operation === 'add'
      ? currentBalance + amount
      : currentBalance - amount

    if (newBalance < 0) {
      throw new Error('Insufficient balance')
    }

    return client.wallet.update({
      where: {
        userId_currency: {
          userId,
          currency,
        },
      },
      data: {
        balance: newBalance,
      },
    })
  }

  /**
   * Get total portfolio value in a specific currency
   */
  static async getPortfolioValue(userId: string, baseCurrency: Currency = Currency.USD) {
    const wallets = await this.getUserWallets(userId)
    let totalValue = 0

    for (const wallet of wallets) {
      const balance = parseFloat(wallet.balance.toString())
      
      if (wallet.currency === baseCurrency) {
        totalValue += balance
      } else {
        // Get FX rate to convert to base currency
        const rate = await prisma.fXRate.findUnique({
          where: {
            fromCurrency_toCurrency: {
              fromCurrency: wallet.currency,
              toCurrency: baseCurrency,
            },
          },
        })

        if (rate) {
          totalValue += balance * parseFloat(rate.rate.toString())
        }
      }
    }

    return totalValue
  }

  /**
   * Check if user has sufficient balance
   */
  static async hasSufficientBalance(
    userId: string,
    currency: Currency,
    amount: number
  ): Promise<boolean> {
    const balance = await this.getBalance(userId, currency)
    return balance >= amount
  }

  /**
   * Get wallet summary for dashboard
   */
  static async getWalletSummary(userId: string) {
    const wallets = await this.getUserWallets(userId)
    const portfolioValue = await this.getPortfolioValue(userId, Currency.USD)

    const summary = {
      wallets: wallets.map(w => ({
        currency: w.currency,
        balance: parseFloat(w.balance.toString()),
        formattedBalance: `${w.currency} ${parseFloat(w.balance.toString()).toFixed(2)}`,
      })),
      totalValueUSD: portfolioValue,
      totalWallets: wallets.length,
    }

    return summary
  }
}