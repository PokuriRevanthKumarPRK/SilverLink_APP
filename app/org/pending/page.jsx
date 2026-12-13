import Link from 'next/link'

export default function OrgPendingPage() {
  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center gap-6 bg-background px-6 py-12">
      <h1 className="text-3xl font-bold text-foreground">Registration submitted</h1>
      <p className="text-lg leading-relaxed text-foreground">
        Your organisation is now <strong>Pending Approval</strong>. A SilverLink platform administrator will review
        your request. Once approved, you can have a subscription activated and begin sponsoring senior members.
      </p>
      <Link href="/org/sign-in" className="text-lg font-bold text-primary underline underline-offset-4">
        Go to staff sign-in
      </Link>
    </main>
  )
}
