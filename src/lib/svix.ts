// lib/svix.ts
import { Webhook } from 'svix'
import { WebhookEvent } from '@clerk/nextjs/server'

const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET

if (!WEBHOOK_SECRET) {
  throw new Error('CLERK_WEBHOOK_SECRET is not set in environment variables')
}

const webhook = new Webhook(WEBHOOK_SECRET)

interface SvixHeaders {
  'svix-id':        string
  'svix-timestamp': string
  'svix-signature': string
}

export function verifyWebhookEvent(body: string, svixHeaders: SvixHeaders): WebhookEvent {
  return webhook.verify(body, svixHeaders) as WebhookEvent
}