import { claimPlatformAdmin } from './action'
import Link from 'next/link'

// Secure one-time setup for the SilverLink Platform Administrator. Requires the
// SILVERLINK_ADMIN_SETUP_TOKEN environment variable, known only to the server.
export default async function AdminSetupPage({ searchParams }) {
  const params = await searchParams
  const error = params?.error
  const messages = {
    missing: 'Please enter the setup token.',
    invalid: 'That setup token is not correct.',
    not_configured:
      'The setup token is not configured on the server. Set the SILVERLINK_ADMIN_SETUP_TOKEN environment variable first.',
  }

  return (
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center bg-background px-6 py-12">
      <form action={claimPlatformAdmin} className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold text-foreground">Platform administrator setup</h1>
          <p className="text-lg leading-relaxed text-muted-foreground">
            Sign in with the account that should become the SilverLink Platform Administrator, then enter the setup
            token. This page works once; the first successful claim becomes the platform administrator.
          </p>
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-destructive/10 p-4 text-base text-destructive">
            {messages[error] ?? messages.invalid}
          </p>
        )}

        {error === 'not_configured' && (
          <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted p-4 text-base text-foreground">
            <p className="font-bold">Where to set the token:</p>
            <p>
              It must go in the app&apos;s own environment settings (the same place SUPABASE_URL lives) — not the
              Supabase dashboard secrets tab, which only affects Supabase edge functions. In Bolt, add it under
              project settings, Environment variables / Secrets, with the name SILVERLINK_ADMIN_SETUP_TOKEN, then
              restart or redeploy the app.
            </p>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <label htmlFor="setupToken" className="font-bold text-foreground">
            Setup token
          </label>
          <input
            id="setupToken"
            name="setupToken"
            type="password"
            required
            className="rounded-lg border border-input bg-background px-4 py-3 text-lg text-foreground"
          />
        </div>

        <button type="submit" className="rounded-xl bg-primary px-8 py-4 text-xl font-bold text-primary-foreground">
          Claim administrator role
        </button>

        <p className="text-base text-muted-foreground">
          Not the platform owner?{' '}
          <Link href="/org/sign-in" className="font-bold text-primary underline underline-offset-4">
            Staff sign-in
          </Link>
        </p>
      </form>
    </main>
  )
}
