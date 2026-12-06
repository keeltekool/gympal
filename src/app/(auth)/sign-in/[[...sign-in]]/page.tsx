import { SignIn } from '@clerk/nextjs'

export const metadata = { title: 'Sign in · GymPal 24/7' }

export default function SignInPage() {
  return <SignIn />
}
