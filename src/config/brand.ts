// config/brand.ts
export const BRAND = {
  name:        'DiasporaBank',
  tagline:     'Send Money Home',
  description: 'Low fees, transparent FX rates, and instant transfers to Nigeria. Built for Africans living abroad.',
} as const

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://diasporabank.com'