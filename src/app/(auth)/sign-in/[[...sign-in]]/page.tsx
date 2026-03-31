// app/sign-in/page.tsx
import { SignIn } from '@clerk/nextjs'
import { AuthPageLayout } from '@/components/auth/auth-page-layout'
import { CLERK_CARD_APPEARANCE } from '@/lib/clerk-appearance'

const SIGN_IN_CONFIG: Partial<React.ComponentProps<typeof SignIn>> = {
  routing: 'path',
  path: '/sign-in',
  signUpUrl: '/sign-up',
  afterSignInUrl: '/dashboard',
}

export default function SignInPage() {
  return (
    <AuthPageLayout>
      <SignIn appearance={CLERK_CARD_APPEARANCE} {...SIGN_IN_CONFIG} />
    </AuthPageLayout>
  )
}