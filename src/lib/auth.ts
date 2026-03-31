import { currentUser } from '@clerk/nextjs/server'
import { prisma } from '@/lib/prisma'
import type { User } from '@prisma/client'

export async function getClerkUser() {
  return currentUser()
}

export async function getAuthenticatedUser() {
  const clerkUser = await currentUser()
  if (!clerkUser?.id) return null

  return prisma.user.findUnique({
    where: { clerkId: clerkUser.id },
  })
}

export function isAdmin(user: User | null | undefined) {
  return user?.role === 'ADMIN'
}
