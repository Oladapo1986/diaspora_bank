import { NextResponse } from 'next/server'
import { FXService } from '@/services/fx.service'

export async function GET() {
  try {
    const rates = await FXService.getAllRates()
    return NextResponse.json({ rates })
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}