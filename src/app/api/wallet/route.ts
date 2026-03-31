// app/api/wallets/route.ts
import { NextResponse } from 'next/server'
import { WalletService } from '@/services/wallet'
import { getAuthenticatedUser } from '@/lib/auth'
import { unauthorized, internalServerError } from '@/lib/response'

export async function GET() {
  try {
    const user = await getAuthenticatedUser()
    if (!user) return unauthorized()

    const summary = await WalletService.getWalletSummary(user.id)

    return NextResponse.json(summary)
  } catch (error) {
    console.error('Wallet summary fetch failed:', { error })
    return internalServerError()
  }
}