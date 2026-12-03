import { AuthForm } from '@/components/auth-form'

export default function SignInPage() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center bg-background px-6 py-12">
      <AuthForm mode="sign-in" />
    </main>
  )
}
