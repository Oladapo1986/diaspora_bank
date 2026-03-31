// app/sign-up/page.tsx
import { SignUp } from '@clerk/nextjs'
import { AuthPageLayout } from '@/components/auth/auth-page-layout'
import { CLERK_CARD_APPEARANCE } from '@/lib/clerk-appearance'

const SIGN_UP_CONFIG: Partial<React.ComponentProps<typeof SignUp>> = {
  routing: 'path',
  path: '/sign-up',
  signInUrl: '/sign-in',
  afterSignUpUrl: '/dashboard',
}

export default function SignUpPage() {
  return (
    <AuthPageLayout>
      <SignUp appearance={CLERK_CARD_APPEARANCE} {...SIGN_UP_CONFIG} />
    </AuthPageLayout>
  )
}