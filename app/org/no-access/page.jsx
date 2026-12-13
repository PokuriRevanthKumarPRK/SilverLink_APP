import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

export default async function OrgNoAccessPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center gap-6 bg-background px-6 py-12">
      <h1 className="text-3xl font-bold text-foreground">No organisation access</h1>
      <p className="text-lg leading-relaxed text-foreground">
        {user
          ? 'This account is not linked to an Active Ageing Centre. If you believe this is a mistake, contact SilverLink support or your organisation administrator.'
          : 'Please sign in with your organisation staff account.'}
      </p>
      <Link href="/org/sign-in" className="text-lg font-bold text-primary underline underline-offset-4">
        Go to staff sign-in
      </Link>
    </main>
  )
}
