import { NextResponse } from 'next/server'
import { currentUser } from '@clerk/nextjs/server'
import { TransactionService } from '@/services/transaction.service'
import { prisma } from '@/lib/prisma'
import { internalServerError, unauthorized, notFound, getErrorMessage } from '@/lib/response'

export async function GET() {
  try {
    const clerkUser = await currentUser()
    
    if (!clerkUser) {
      return unauthorized()
    }

    const user = await prisma.user.findUnique({
      where: { clerkId: clerkUser.id },
    })

    if (!user) {
      return notFound('User not found')
    }

    const transactions = await TransactionService.getUserTransactions(user.id)

    return NextResponse.json({ transactions })
  } catch (error: unknown) {
    return internalServerError(getErrorMessage(error))
  }
}