import { NextResponse } from 'next/server'
import { FXService } from '@/services/fx.service'
import { internalServerError, getErrorMessage } from '@/lib/response'

export async function GET() {
  try {
    const rates = await FXService.getAllRates()
    return NextResponse.json({ rates })
  } catch (error: unknown) {
    return internalServerError(getErrorMessage(error))
  }
}