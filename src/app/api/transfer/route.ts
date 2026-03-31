// app/api/transfer/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { Currency } from '@prisma/client'
import { TransactionService } from '@/services/transaction.service'
import { FXService } from '@/services/fx.service'
import { getAuthenticatedUser, getClerkUser } from '@/lib/auth'
import { isValidEmail } from '@/lib/utils'
import {
  unauthorized,
  badRequest,
  internalServerError,
} from '@/lib/response'

const VALID_CURRENCIES = new Set(Object.values(Currency))

function isValidCurrency(value: unknown): value is Currency {
  return typeof value === 'string' && VALID_CURRENCIES.has(value as Currency)
}

function parsePositiveFloat(value: string | null): number | null {
  if (!value) return null
  const n = parseFloat(value)
  return Number.isFinite(n) && n > 0 ? n : null
}

export async function POST(request: NextRequest) {
  try {
    const user = await getAuthenticatedUser()
    if (!user) return unauthorized()

    const body = await request.json()
    const { recipientEmail, fromCurrency, toCurrency, amount, idempotencyKey } = body

    if (!recipientEmail || !fromCurrency || !toCurrency || amount == null) {
      return badRequest('Missing required fields')
    }

    if (!isValidEmail(recipientEmail)) {
      return badRequest('Invalid recipient email')
    }

    const parsedAmount = Number(amount)
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return badRequest('Amount must be greater than 0')
    }

    if (!isValidCurrency(fromCurrency) || !isValidCurrency(toCurrency)) {
      return badRequest('Invalid currency')
    }

    if (user.email === recipientEmail) {
      return badRequest('Cannot send money to yourself')
    }

    const result = await TransactionService.processTransfer({
      senderUserId: user.id,
      recipientEmail,
      fromCurrency,
      toCurrency,
      amount: parsedAmount,
      idempotencyKey: typeof idempotencyKey === 'string' ? idempotencyKey : undefined,
    })

    if (!result.success) {
      return badRequest(result.error ?? 'Transfer failed')
    }

    return NextResponse.json({
      success: true,
      transaction: result.transaction ?? result.pendingTransfer,
    })
  } catch (error) {
    console.error('Transfer failed:', { error })
    return internalServerError()
  }
}

export async function GET(request: NextRequest) {
  try {
    const clerkUser = await getClerkUser()
    if (!clerkUser) return unauthorized()

    const { searchParams } = new URL(request.url)
    const fromCurrency = searchParams.get('fromCurrency')
    const toCurrency   = searchParams.get('toCurrency')
    const amount       = parsePositiveFloat(searchParams.get('amount'))

    if (!isValidCurrency(fromCurrency) || !isValidCurrency(toCurrency) || !amount) {
      return badRequest('Missing or invalid parameters')
    }

    const preview = await FXService.getTransferPreview(fromCurrency, toCurrency, amount)

    return NextResponse.json(preview)
  } catch (error) {
    console.error('Transfer preview failed:', { error })
    return internalServerError()
  }
}