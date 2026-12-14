'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslation } from '@/components/i18n-provider'
import { Button } from '@/components/ui/button'
import { REGION_OPTIONS } from '@/lib/regions'
import { LOCALES, LOCALE_NAMES } from '@/lib/locale'
import { sendJson } from '@/lib/fetcher'
import { MAX_INTERESTS } from '@/lib/validation'
import { FaceAgeCheck } from '@/components/face-age-check'

const STEP_COUNT = 3

function toggle(list, value) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
}

export function OnboardingForm({
  locale,
  interests,
  initialName,
  initialLanguages,
  initialRegion,
  initialInterestIds,
}) {
  const { t } = useTranslation()
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [displayName, setDisplayName] = useState(initialName === 'Friend' ? '' : initialName)
  const [spokenLanguages, setSpokenLanguages] = useState(initialLanguages?.length ? initialLanguages : [locale])
  const [broadRegion, setBroadRegion] = useState(initialRegion)
  const [interestIds, setInterestIds] = useState(initialInterestIds)
  const [yearOfBirth, setYearOfBirth] = useState('')
  const [faceAgeConfirmed, setFaceAgeConfirmed] = useState(false)
  const [error, setError] = useState('')
  const [isPending, setIsPending] = useState(false)

  const interestName = (interest) => interest[`name_${locale}`] ?? interest.name_en

  function canContinue() {
    if (step === 0) return displayName.trim().length > 0 && spokenLanguages.length > 0
    if (step === 1) return interestIds.length > 0
    return /^\d{4}$/.test(yearOfBirth) && faceAgeConfirmed
  }

  async function finish(event) {
    event.preventDefault()
    setError('')
    setIsPending(true)

    const ageResult = await sendJson('/api/verify-age', 'POST', { yearOfBirth: Number(yearOfBirth) })
    if (!ageResult.ok || !ageResult.data.eligible) {
      setIsPending(false)
      setError(t('ageNotEligible'))
      return
    }

    const profileResult = await sendJson('/api/profile', 'PATCH', {
      displayName: displayName.trim(),
      spokenLanguages,
      broadRegion,
      interestIds,
      onboardingCompleted: true,
    })
    setIsPending(false)
    if (!profileResult.ok) {
      setError(t('errorGeneric'))
      return
    }
    router.push('/home')
    router.refresh()
  }

  return (
    <form onSubmit={finish} className="mx-auto flex max-w-2xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-balance text-3xl font-bold text-foreground">{t('onboardingTitle')}</h1>
        <p role="status" className="text-lg text-muted-foreground">
          {t('stepOf', { current: step + 1, total: STEP_COUNT })}
        </p>
      </header>

      {step === 0 && (
        <section className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <label htmlFor="displayName" className="text-lg font-bold text-foreground">
              {t('displayName')}
            </label>
            <input
              id="displayName"
              type="text"
              value={displayName}
              maxLength={60}
              onChange={(event) => setDisplayName(event.target.value)}
              className="rounded-lg border border-input bg-background px-4 py-3 text-lg text-foreground"
            />
          </div>
          <fieldset className="flex flex-col gap-3">
            <legend className="text-lg font-bold text-foreground">{t('spokenLanguages')}</legend>
            {LOCALES.map((code) => (
              <label key={code} className="flex items-center gap-3 text-lg text-foreground">
                <input
                  type="checkbox"
                  checked={spokenLanguages.includes(code)}
                  onChange={() => setSpokenLanguages(toggle(spokenLanguages, code))}
                  className="size-5"
                />
                {LOCALE_NAMES[code]}
              </label>
            ))}
          </fieldset>
          <fieldset className="flex flex-col gap-3">
            <legend className="text-lg font-bold text-foreground">{t('area')}</legend>
            {REGION_OPTIONS.map((option) => (
              <label key={option.value} className="flex items-center gap-3 text-lg text-foreground">
                <input
                  type="radio"
                  name="broadRegion"
                  value={option.value}
                  checked={broadRegion === option.value}
                  onChange={() => setBroadRegion(option.value)}
                  className="size-5"
                />
                {t(option.labelKey)}
              </label>
            ))}
          </fieldset>
        </section>
      )}

      {step === 1 && (
        <section className="flex flex-col gap-4">
          <p className="text-lg leading-relaxed text-muted-foreground">{t('interestsIntro')}</p>
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="sr-only">{t('interestsLabel')}</legend>
            {interests.map((interest) => {
              const isChecked = interestIds.includes(interest.id)
              const isDisabled = !isChecked && interestIds.length >= MAX_INTERESTS
              return (
                <label
                  key={interest.id}
                  className={`flex items-center gap-3 rounded-lg border p-3 text-lg ${
                    isChecked ? 'border-primary bg-muted text-foreground' : 'border-border bg-card text-foreground'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    disabled={isDisabled}
                    onChange={() => setInterestIds(toggle(interestIds, interest.id))}
                    className="size-5"
                  />
                  {interestName(interest)}
                </label>
              )
            })}
          </fieldset>
        </section>
      )}

      {step === 2 && (
        <section className="flex flex-col gap-4">
          <p className="text-lg leading-relaxed text-muted-foreground">{t('verifyIntro')}</p>
          <FaceAgeCheck
            locale={locale}
            onVerified={(age) => {
              setFaceAgeConfirmed(true)
              setError('')
            }}
            onRejected={(age) => {
              setFaceAgeConfirmed(false)
              setError(t('ageNotEligible'))
            }}
          />
          <p className="rounded-lg bg-muted p-4 text-base text-foreground">{t('demoVerifyNotice')}</p>
          <div className="flex flex-col gap-2">
            <label htmlFor="yearOfBirth" className="text-lg font-bold text-foreground">
              {t('yearOfBirth')}
            </label>
            <input
              id="yearOfBirth"
              type="text"
              inputMode="numeric"
              pattern="\d{4}"
              maxLength={4}
              value={yearOfBirth}
              onChange={(event) => setYearOfBirth(event.target.value)}
              className="max-w-xs rounded-lg border border-input bg-background px-4 py-3 text-lg text-foreground"
            />
          </div>
        </section>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-destructive/10 p-4 text-lg text-destructive">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between gap-4">
        <Button type="button" variant="outline" size="lg" onClick={() => setStep(step - 1)} disabled={step === 0}>
          {t('back')}
        </Button>
        {step < STEP_COUNT - 1 ? (
          <Button type="button" size="lg" onClick={() => setStep(step + 1)} disabled={!canContinue()}>
            {t('next')}
          </Button>
        ) : (
          <Button type="submit" size="lg" disabled={!canContinue() || isPending}>
            {t('verifyAge')}
          </Button>
        )}
      </div>
    </form>
  )
}
