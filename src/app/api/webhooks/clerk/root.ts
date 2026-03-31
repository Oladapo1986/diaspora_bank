// app/api/webhooks/clerk/route.ts
import { headers } from 'next/headers'
import { verifyWebhookEvent } from '@/lib/svix'
import { provisionNewUser } from '@/lib/provision-user'

export async function POST(req: Request) {
  const headerPayload = await headers()

  const svixId        = headerPayload.get('svix-id')
  const svixTimestamp = headerPayload.get('svix-timestamp')
  const svixSignature = headerPayload.get('svix-signature')

  if (!svixId || !svixTimestamp || !svixSignature) {
    return new Response('Missing svix headers', { status: 400 })
  }

  const body = JSON.stringify(await req.json())

  let evt
  try {
    evt = verifyWebhookEvent(body, {
      'svix-id':        svixId,
      'svix-timestamp': svixTimestamp,
      'svix-signature': svixSignature,
    })
  } catch {
    return new Response('Webhook verification failed', { status: 400 })
  }

  if (evt.type === 'user.created') {
    const data = evt.data as {
      id: string
      email_addresses?: Array<{ email_address?: string }>
      first_name?: string
      last_name?: string
    }

    const { id, email_addresses, first_name, last_name } = data
    const email = email_addresses?.[0]?.email_address

    if (!email) {
      console.error('user.created event missing email', { clerkId: id })
      return new Response('Missing email address', { status: 400 })
    }

    try {
      await provisionNewUser(id, email, first_name ?? undefined, last_name ?? undefined)
    } catch (error) {
      console.error('User provisioning failed:', { clerkId: id, error })
      return new Response('Failed to provision user', { status: 500 })
    }
  }

  return new Response('OK', { status: 200 })
}