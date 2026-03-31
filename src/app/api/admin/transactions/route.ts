import { NextResponse } from 'next/server'
import { currentUser } from '@clerk/nextjs/server'
import { TransactionService } from '@/services/transaction.service'
import { prisma } from '@/lib/prisma'
import { forbidden, internalServerError, getErrorMessage, unauthorized, notFound } from '@/lib/response'

export async function GET() {
  try {
    const clerkUser = await currentUser()
    
    if (!clerkUser) {
      return unauthorized()
    }

    // Get user from database and check if admin
    const user = await prisma.user.findUnique({
      where: { clerkId: clerkUser.id },
    })

    if (!user) {
      return notFound('User not found')
    }

    if (user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN') {
      return forbidden('Admin access required')
    }

    // Get all transactions
    const transactions = await TransactionService.getAllTransactions(100)

    return NextResponse.json({ transactions })
  } catch (error: unknown) {
    console.error('Admin transactions API error:', error)
    return internalServerError(getErrorMessage(error))
  }
}