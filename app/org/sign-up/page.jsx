import { OrgAuthForm } from '@/components/org/org-auth-form'

export default function OrgSignUpPage() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center bg-background px-6 py-12">
      <OrgAuthForm mode="sign-up" />
    </main>
  )
}
