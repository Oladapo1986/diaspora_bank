import { prisma } from '@/lib/prisma'
import { Currency, FeeType, Prisma } from '@prisma/client'

export interface FXConversion {
  fromCurrency: Currency
  toCurrency: Currency
  fromAmount: number
  toAmount: number
  rate: number
  spread: number
  effectiveRate: number
}

export interface FeeCalculation {
  feeAmount: number
  feeType: FeeType
  feeCurrency: Currency
  totalAmount: number
}

export class FXService {
  /**
   * Get FX rate between two currencies
   */
  static async getRate(fromCurrency: Currency, toCurrency: Currency) {
    // Same currency - rate is 1
    if (fromCurrency === toCurrency) {
      return {
        rate: 1,
        spread: 0,
        effectiveRate: 1,
      }
    }

    const fxRate = await prisma.fXRate.findUnique({
      where: {
        fromCurrency_toCurrency: {
          fromCurrency,
          toCurrency,
        },
      },
    })

    if (!fxRate) {
      throw new Error(`FX rate not found for ${fromCurrency} to ${toCurrency}`)
    }

    const rate = parseFloat(fxRate.rate.toString())
    const spread = parseFloat(fxRate.spread.toString())
    const effectiveRate = rate * (1 - spread) // Apply spread

    return {
      rate,
      spread,
      effectiveRate,
    }
  }

  /**
   * Calculate conversion amount
   */
  static async calculateConversion(
    fromCurrency: Currency,
    toCurrency: Currency,
    fromAmount: number
  ): Promise<FXConversion> {
    const { rate, spread, effectiveRate } = await this.getRate(fromCurrency, toCurrency)
    const toAmount = fromAmount * effectiveRate

    return {
      fromCurrency,
      toCurrency,
      fromAmount,
      toAmount,
      rate,
      spread,
      effectiveRate,
    }
  }

  /**
   * Calculate transfer fee
   */
  static async calculateFee(
    amount: number,
    currency: Currency,
    fromCurrency?: Currency,
    toCurrency?: Currency
  ): Promise<FeeCalculation> {
    // Get active fee configuration
    const feeConfig = await prisma.feeConfig.findFirst({
      where: {
        isActive: true,
        OR: [
          { currency },
          { fromCurrency, toCurrency },
        ],
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    if (!feeConfig) {
      // Default fee if no configuration found
      return {
        feeAmount: 2.50,
        feeType: FeeType.FLAT_FEE,
        feeCurrency: currency,
        totalAmount: amount + 2.50,
      }
    }

    let feeAmount = 0

    if (feeConfig.feeType === 'FLAT_FEE' && feeConfig.flatFee) {
      feeAmount = parseFloat(feeConfig.flatFee.toString())
    } else if (feeConfig.feeType === 'PERCENTAGE_FEE' && feeConfig.percentageFee) {
      const percentFee = amount * parseFloat(feeConfig.percentageFee.toString())
      
      // Apply min/max limits
      if (feeConfig.minFee) {
        feeAmount = Math.max(percentFee, parseFloat(feeConfig.minFee.toString()))
      }
      if (feeConfig.maxFee) {
        feeAmount = Math.min(feeAmount || percentFee, parseFloat(feeConfig.maxFee.toString()))
      }
      if (!feeAmount) {
        feeAmount = percentFee
      }
    }

    return {
      feeAmount,
      feeType: feeConfig.feeType,
      feeCurrency: feeConfig.currency,
      totalAmount: amount + feeAmount,
    }
  }

  /**
   * Get all active FX rates
   */
  static async getAllRates() {
    const rates = await prisma.fXRate.findMany({
      where: { isActive: true },
      orderBy: [
        { fromCurrency: 'asc' },
        { toCurrency: 'asc' },
      ],
    })

    return rates.map(r => ({
      fromCurrency: r.fromCurrency,
      toCurrency: r.toCurrency,
      rate: parseFloat(r.rate.toString()),
      spread: parseFloat(r.spread.toString()),
      effectiveRate: parseFloat(r.rate.toString()) * (1 - parseFloat(r.spread.toString())),
    }))
  }

  /**
   * Update FX rate (admin only)
   */
  static async updateRate(
    fromCurrency: Currency,
    toCurrency: Currency,
    newRate: number,
    spread?: number
  ) {
    const updateData: Prisma.FXRateUpdateInput = {
      rate: newRate,
    }

    if (spread !== undefined) {
      updateData.spread = spread
    }

    return prisma.fXRate.update({
      where: {
        fromCurrency_toCurrency: {
          fromCurrency,
          toCurrency,
        },
      },
      data: updateData,
    })
  }

  /**
   * Create new FX rate pair
   */
  static async createRate(
    fromCurrency: Currency,
    toCurrency: Currency,
    rate: number,
    spread: number = 0.015
  ) {
    return prisma.fXRate.create({
      data: {
        fromCurrency,
        toCurrency,
        rate,
        spread,
      },
    })
  }

  /**
   * Get conversion preview with fees
   */
  static async getTransferPreview(
    fromCurrency: Currency,
    toCurrency: Currency,
    amount: number
  ) {
    const conversion = await this.calculateConversion(fromCurrency, toCurrency, amount)
    const fee = await this.calculateFee(amount, fromCurrency, fromCurrency, toCurrency)

    return {
      ...conversion,
      fee: fee.feeAmount,
      feeType: fee.feeType,
      totalDebit: fee.totalAmount,
      recipientReceives: conversion.toAmount,
      breakdown: {
        sendAmount: amount,
        fxRate: conversion.effectiveRate,
        spread: `${(conversion.spread * 100).toFixed(2)}%`,
        fee: fee.feeAmount,
        total: fee.totalAmount,
      },
    }
  }
}