// lib/clerk-appearance.ts
type ClerkAppearanceConfig = {
  elements?: {
    rootBox?: string
    card?: string
    avatarBox?: string
  }
}

export const CLERK_CARD_APPEARANCE: ClerkAppearanceConfig = {
  elements: {
    rootBox: 'mx-auto',
    card: 'shadow-lg',
  },
}

export const CLERK_AVATAR_APPEARANCE: ClerkAppearanceConfig = {
  elements: {
    avatarBox: 'w-10 h-10',
  },
}