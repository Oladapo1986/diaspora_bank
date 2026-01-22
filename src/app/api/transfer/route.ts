import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@clerk/nextjs/server'
import { TransactionService } from '@/services/transaction.service'
import { Currency } from '@prisma/client'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    // Get authenticated user from Clerk
    const clerkUser = await currentUser()
    
    if (!clerkUser) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { clerkId: clerkUser.id },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Parse request body
    const body = await request.json()
    const {
      recipientEmail,
      fromCurrency,
      toCurrency,
      amount,
      idempotencyKey,
    } = body

    // Validate inputs
    if (!recipientEmail || !fromCurrency || !toCurrency || !amount) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    if (amount <= 0) {
      return NextResponse.json(
        { error: 'Amount must be greater than 0' },
        { status: 400 }
      )
    }

    if (user.email === recipientEmail) {
      return NextResponse.json(
        { error: 'Cannot send money to yourself' },
        { status: 400 }
      )
    }

    // Process transfer
    const result = await TransactionService.processTransfer({
      senderUserId: user.id,
      recipientEmail,
      fromCurrency: fromCurrency as Currency,
      toCurrency: toCurrency as Currency,
      amount: parseFloat(amount),
      idempotencyKey,
    })

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      data: result.transaction || result.pendingTransfer,
    })
  } catch (error: any) {
    console.error('Transfer API error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}

// Get transfer preview (calculate fees and FX)
export async function GET(request: NextRequest) {
  try {
    const clerkUser = await currentUser()
    
    if (!clerkUser) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const fromCurrency = searchParams.get('fromCurrency') as Currency
    const toCurrency = searchParams.get('toCurrency') as Currency
    const amount = parseFloat(searchParams.get('amount') || '0')

    if (!fromCurrency || !toCurrency || !amount) {
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400 }
      )
    }

    const { FXService } = await import('@/services/fx.service')
    const preview = await FXService.getTransferPreview(
      fromCurrency,
      toCurrency,
      amount
    )

    return NextResponse.json(preview)
  } catch (error: any) {
    console.error('Transfer preview error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}