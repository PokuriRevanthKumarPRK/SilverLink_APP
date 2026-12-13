'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useTranslation } from '@/components/i18n-provider'
import { Button } from '@/components/ui/button'
import { MIN_PASSWORD_LENGTH } from '@/lib/validation'
import { createClient } from '@/lib/supabase/client'

const INVITE_CODE_PATTERN = /^[A-Za-z0-9-]{3,40}$/

export function AuthForm({ mode }) {
  const { t, locale } = useTranslation()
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
    const invitationCode = String(form.get('invitationCode') ?? '').trim()
    setError('')

    if (isSignUp && (displayName.length === 0 || password.length < MIN_PASSWORD_LENGTH)) {
      setError(t('passwordHint'))
      return
    }

    setIsPending(true)
    const supabase = createClient()

    if (isSignUp) {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo:
            process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ?? `${window.location.origin}/auth/callback`,
          data: { display_name: displayName, preferred_language: locale },
        },
      })
      setIsPending(false)
      if (signUpError) {
        setError(t('errorGeneric'))
        return
      }
      if (invitationCode) {
        if (!INVITE_CODE_PATTERN.test(invitationCode)) {
          setError(t('errorGeneric'))
          return
        }
        try {
          const response = await fetch('/api/invitations/redeem', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: invitationCode }),
          })
          if (!response.ok) {
            setError(t('errorGeneric'))
            return
          }
        } catch {
          setError(t('errorGeneric'))
          return
        }
      }
      if (data.session) {
        router.push('/onboarding')
        router.refresh()
        return
      }
      setCheckEmail(true)
      return
    }

    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
    setIsPending(false)
    if (signInError) {
      setError(signInError.code === 'email_not_confirmed' ? t('emailNotConfirmed') : t('invalidCredentials'))
      return
    }
    router.push('/home')
    router.refresh()
  }

  if (checkEmail) {
    return (
      <div role="status" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-8">
        <p className="text-xl leading-relaxed text-foreground">{t('emailNotConfirmed')}</p>
        <Link href="/sign-in" className="text-lg font-bold text-primary underline underline-offset-4">
          {t('signIn')}
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-8">
      <h1 className="text-3xl font-bold text-foreground">{isSignUp ? t('signUp') : t('signIn')}</h1>

      {isSignUp && (
        <div className="flex flex-col gap-2">
          <label htmlFor="displayName" className="text-lg font-bold text-foreground">
            {t('displayName')}
          </label>
          <input
            id="displayName"
            name="displayName"
            type="text"
            autoComplete="given-name"
            required
            maxLength={60}
            className="rounded-lg border border-input bg-background px-4 py-3 text-lg text-foreground"
          />
        </div>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor="email" className="text-lg font-bold text-foreground">
          {t('email')}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className="rounded-lg border border-input bg-background px-4 py-3 text-lg text-foreground"
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="password" className="text-lg font-bold text-foreground">
          {t('password')}
        </label>
        {isSignUp && <p className="text-base text-muted-foreground">{t('passwordHint')}</p>}
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          required
          minLength={isSignUp ? MIN_PASSWORD_LENGTH : undefined}
          className="rounded-lg border border-input bg-background px-4 py-3 text-lg text-foreground"
        />
      </div>

      {isSignUp && (
        <div className="flex flex-col gap-2">
          <label htmlFor="invitationCode" className="text-lg font-bold text-foreground">
            {t('invitationCodeLabel')}
          </label>
          <p className="text-base text-muted-foreground">{t('invitationCodeHint')}</p>
          <input
            id="invitationCode"
            name="invitationCode"
            type="text"
            maxLength={40}
            className="rounded-lg border border-input bg-background px-4 py-3 text-lg text-foreground"
          />
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 p-4 text-lg text-destructive">
          {error}
        </p>
      )}

      <Button type="submit" size="lg" disabled={isPending}>
        {isSignUp ? t('signUp') : t('signIn')}
      </Button>

      <p className="text-lg text-foreground">
        {isSignUp ? (
          <Link href="/sign-in" className="font-bold text-primary underline underline-offset-4">
            {t('signIn')}
          </Link>
        ) : (
          <Link href="/sign-up" className="font-bold text-primary underline underline-offset-4">
            {t('signUp')}
          </Link>
        )}
      </p>
    </form>
  )
}
