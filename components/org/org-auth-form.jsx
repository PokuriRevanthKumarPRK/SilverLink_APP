'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

// Org staff (administrators and volunteers) sign in here with the same Supabase auth
// as the Customer app. Role and organisation membership are resolved server-side.
export function OrgAuthForm({ mode = 'sign-in' }) {
  const router = useRouter()
  const [error, setError] = useState('')
  const [isPending, setIsPending] = useState(false)
  const [checkEmail, setCheckEmail] = useState(false)
  const isSignUp = mode === 'sign-up'

  async function handleSubmit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')
    const displayName = String(form.get('displayName') ?? '').trim()
    setError('')
    setIsPending(false)

    const supabase = createClient()

    if (isSignUp) {
      if (displayName.length === 0 || password.length < 8) {
        setError('Please enter your name and a password of at least 8 characters.')
        return
      }
      setIsPending(true)
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo:
            process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ?? `${window.location.origin}/auth/callback`,
          data: { display_name: displayName, preferred_language: 'en' },
        },
      })
      setIsPending(false)
      if (signUpError) {
        setError(signUpError.message || 'Could not create the account. Please try again.')
        return
      }
      if (data.session) {
        router.push('/org/register')
        router.refresh()
        return
      }
      setCheckEmail(true)
      return
    }

    setIsPending(true)
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
    setIsPending(false)
    if (signInError) {
      setError(
        signInError.code === 'email_not_confirmed'
          ? 'Please confirm your email first.'
          : 'Email or password is not correct.',
      )
      return
    }
    router.push('/org')
    router.refresh()
  }

  if (checkEmail) {
    return (
      <div role="status" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-8">
        <p className="text-xl leading-relaxed text-foreground">
          Please check your email and open the confirmation link first.
        </p>
        <Link href="/org/sign-in" className="text-lg font-bold text-primary underline underline-offset-4">
          Sign in
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-8">
      <h1 className="text-3xl font-bold text-foreground">SilverLink Org</h1>
      <p className="text-lg leading-relaxed text-muted-foreground">
        {isSignUp
          ? 'Create a staff account for your Active Ageing Centre.'
          : 'Staff sign-in for Active Ageing Centres.'}
      </p>

      {isSignUp && (
        <div className="flex flex-col gap-2">
          <label htmlFor="org-display-name" className="text-lg font-bold text-foreground">
            Your name
          </label>
          <input
            id="org-display-name"
            name="displayName"
            type="text"
            autoComplete="name"
            required
            maxLength={60}
            className="rounded-lg border border-input bg-background px-4 py-3 text-lg text-foreground"
          />
        </div>
      )}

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
        {isPending ? 'Please wait...' : isSignUp ? 'Create account' : 'Sign in'}
      </button>

      <p className="text-base text-muted-foreground">
        {isSignUp ? (
          <>
            Already have a staff account?{' '}
            <Link href="/org/sign-in" className="font-bold text-primary underline underline-offset-4">
              Sign in
            </Link>
          </>
        ) : (
          <>
            New to SilverLink Org?{' '}
            <Link href="/org/sign-up" className="font-bold text-primary underline underline-offset-4">
              Create a staff account
            </Link>
          </>
        )}
      </p>

      <p className="text-base text-muted-foreground">
        Are you a senior member?{' '}
        <Link href="/sign-in" className="font-bold text-primary underline underline-offset-4">
          Use the SilverLink Customer app instead
        </Link>
      </p>
    </form>
  )
}
