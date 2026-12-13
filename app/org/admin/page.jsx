import { OrgShell } from '@/components/org/org-shell'
import { isPlatformAdmin } from '@/lib/server/org-guard'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import Link from 'next/link'

export default async function AdminEntryPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user && (await isPlatformAdmin(supabase, user.id))) {
    const { redirect } = await import('next/navigation')
    redirect('/org/admin/console')
  }

  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center gap-6 bg-background px-6 py-12">
      <h1 className="text-3xl font-bold text-foreground">Platform administration</h1>
      <p className="text-lg leading-relaxed text-foreground">
        This area is restricted to the SilverLink Platform Administrator. If you are the platform owner, sign in and
        complete the one-time setup with your setup token.
      </p>
      <Link href="/org/admin-setup" className="text-lg font-bold text-primary underline underline-offset-4">
        Go to administrator setup
      </Link>
    </main>
  )
}
