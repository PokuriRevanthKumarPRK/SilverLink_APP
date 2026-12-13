'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

// Org staff (administrators and volunteers) sign in here with the same Supabase auth
// as the Customer app. Role and organisation membership are resolved server-side.
export function OrgAuthForm() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [isPending, setIsPending] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    setError('')
    setIsPending(true)

    const supabase = createClient()
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
    setIsPending(false)
    if (signInError) {
      setError(signInError.code === 'email_not_confirmed' ? 'Please confirm your email first.' : 'Email or password is not correct.')
      return
    }
    router.push('/org')
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-8">
      <h1 className="text-3xl font-bold text-foreground">SilverLink Org</h1>
      <p className="text-lg leading-relaxed text-muted-foreground">
        Staff sign-in for Active Ageing Centres.
      </p>

      <div className="flex flex-col gap-2">
        <label htmlFor="org-email" className="text-lg font-bold text-foreground">
          Email
        </label>
        <input
          id="org-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="rounded-lg border border-input bg-background px-4 py-3 text-lg text-foreground"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="org-password" className="text-lg font-bold text-foreground">
          Password
        </label>
        <input
          id="org-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="rounded-lg border border-input bg-background px-4 py-3 text-lg text-foreground"
        />
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 p-4 text-lg text-destructive">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="rounded-xl bg-primary px-8 py-4 text-xl font-bold text-primary-foreground disabled:opacity-50"
      >
        {isPending ? 'Signing in...' : 'Sign in'}
      </button>

      <p className="text-base text-muted-foreground">
        Are you a senior member?{' '}
        <Link href="/sign-in" className="font-bold text-primary underline underline-offset-4">
          Use the SilverLink Customer app instead
        </Link>
      </p>
    </form>
  )
}
