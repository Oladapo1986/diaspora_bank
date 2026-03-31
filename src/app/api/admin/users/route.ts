// app/api/admin/users/route.ts
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getAuthenticatedUser, isAdmin } from '@/lib/auth'
import { unauthorized, forbidden, internalServerError } from '@/lib/response'

const MAX_ADMIN_USERS = 500

const USER_LIST_SELECT = {
  id:        true,
  email:     true,
  name:      true,
  role:      true,
  kycStatus: true,
  isActive:  true,
  createdAt: true,
} as const

export async function GET() {
  try {
    const user = await getAuthenticatedUser()

    if (!user)          return unauthorized()
    if (!isAdmin(user)) return forbidden()

    const users = await prisma.user.findMany({
      select:   USER_LIST_SELECT,
      orderBy:  { createdAt: 'desc' },
      take:     MAX_ADMIN_USERS,
    })

    return NextResponse.json({ users })
  } catch (error) {
    console.error('Admin users fetch failed:', { error })
    return internalServerError()
  }
}