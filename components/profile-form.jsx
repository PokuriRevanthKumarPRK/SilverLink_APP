'use client'

import { useState } from 'react'
import { useTranslation } from '@/components/i18n-provider'
import { Button } from '@/components/ui/button'
import { REGION_OPTIONS } from '@/lib/regions'
import { LOCALES, LOCALE_NAMES } from '@/lib/locale'
import { sendJson } from '@/lib/fetcher'
import { MAX_INTERESTS } from '@/lib/validation'

function toggle(list, value) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
}

export function ProfileForm({
  locale,
  interests,
  initialName,
  initialLanguages,
  initialRegion,
  initialAvailable,
  initialInterestIds,
  isVerified,
}) {
  const { t } = useTranslation()
  const [displayName, setDisplayName] = useState(initialName)
  const [spokenLanguages, setSpokenLanguages] = useState(initialLanguages)
  const [broadRegion, setBroadRegion] = useState(initialRegion)
  const [isAvailable, setIsAvailable] = useState(initialAvailable)
  const [interestIds, setInterestIds] = useState(initialInterestIds)
  const [status, setStatus] = useState('')
  const [isPending, setIsPending] = useState(false)

  const interestName = (interest) => interest[`name_${locale}`] ?? interest.name_en

  async function save(event) {
    event.preventDefault()
    setStatus('')
    setIsPending(true)
    const result = await sendJson('/api/profile', 'PATCH', {
      displayName: displayName.trim(),
      spokenLanguages,
      broadRegion,
      availableForMatching: isAvailable,
      interestIds,
    })
    setIsPending(false)
    setStatus(result.ok ? t('saved') : t('errorGeneric'))
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-8">
      <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-6">
        <h2 className="text-2xl font-bold text-foreground">{t('verificationStatus')}</h2>
        <p className="text-lg text-foreground">
          {isVerified ? t('verifiedDemo') : t('notVerified')}
        </p>
      </section>

      <div className="flex flex-col gap-2">
        <label htmlFor="profileName" className="text-lg font-bold text-foreground">
          {t('displayName')}
        </label>
        <input
          id="profileName"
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
              disabled={spokenLanguages.length === 1 && spokenLanguages.includes(code)}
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
              name="profileRegion"
              value={option.value}
              checked={broadRegion === option.value}
              onChange={() => setBroadRegion(option.value)}
              className="size-5"
            />
            {t(option.labelKey)}
          </label>
        ))}
      </fieldset>

      <label className="flex items-center gap-3 text-lg text-foreground">
        <input
          type="checkbox"
          checked={isAvailable}
          onChange={(event) => setIsAvailable(event.target.checked)}
          className="size-5"
        />
        {t('connectTitle')}
      </label>

      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="text-lg font-bold text-foreground">{t('manageInterests')}</legend>
        {interests.map((interest) => {
          const isChecked = interestIds.includes(interest.id)
          const isDisabled = !isChecked && interestIds.length >= MAX_INTERESTS
          return (
            <label
              key={interest.id}
              className={`flex items-center gap-3 rounded-lg border p-3 text-lg text-foreground ${
                isChecked ? 'border-primary bg-muted' : 'border-border bg-card'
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

      <div className="flex items-center gap-4">
        <Button type="submit" size="lg" disabled={isPending || displayName.trim().length === 0 || interestIds.length === 0}>
          {t('save')}
        </Button>
        {status && (
          <p role="status" className="text-lg text-foreground">
            {status}
          </p>
        )}
      </div>
    </form>
  )
}
