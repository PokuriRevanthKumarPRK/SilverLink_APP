'use client'

import { useState } from 'react'
import { useTranslation } from '@/components/i18n-provider'
import { Button } from '@/components/ui/button'
import { sendJson } from '@/lib/fetcher'

const REPORT_CATEGORIES = [
  { value: 'harassment', label: 'Harassment or rude behaviour' },
  { value: 'scam_or_money', label: 'Asking for money or personal details' },
  { value: 'inappropriate_content', label: 'Inappropriate content' },
  { value: 'underage_user', label: 'Possibly under 65' },
  { value: 'other', label: 'Something else' },
]

export function SafetyPanel({ partnerId, partnerName }) {
  const { t } = useTranslation()
  const [isBlocked, setIsBlocked] = useState(false)
  const [isReported, setIsReported] = useState(false)
  const [isReporting, setIsReporting] = useState(false)
  const [category, setCategory] = useState(REPORT_CATEGORIES[0].value)
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')

  async function blockPerson() {
    setError('')
    const result = await sendJson('/api/safety/block', 'POST', { userId: partnerId })
    if (result.ok) setIsBlocked(true)
    else setError(t('errorGeneric'))
  }

  async function reportPerson(event) {
    event.preventDefault()
    setError('')
    const result = await sendJson('/api/safety/report', 'POST', { userId: partnerId, category, description })
    if (result.ok) {
      setIsReported(true)
      setIsReporting(false)
    } else {
      setError(t('errorGeneric'))
    }
  }

  return (
    <section aria-labelledby="safety-heading" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6">
      <h2 id="safety-heading" className="text-2xl font-bold text-foreground">
        {t('safetyTitle')}
      </h2>
      <p className="text-lg leading-relaxed text-foreground">{t('safetyBody')}</p>

      {error && (
        <p role="alert" className="text-lg text-destructive">
          {error}
        </p>
      )}

      {isBlocked ? (
        <p role="status" className="text-lg text-foreground">{t('blockDone')}</p>
      ) : (
        <Button variant="outline" onClick={blockPerson}>
          {t('blockPerson')} ({partnerName})
        </Button>
      )}

      {isReported ? (
        <p role="status" className="text-lg text-foreground">{t('reportSent')}</p>
      ) : isReporting ? (
        <form onSubmit={reportPerson} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <label htmlFor="report-category" className="text-lg font-bold text-foreground">
              {t('reportPerson')}
            </label>
            <select
              id="report-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="rounded-lg border border-input bg-background px-3 py-3 text-lg text-foreground"
            >
              {REPORT_CATEGORIES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="report-description" className="text-lg font-bold text-foreground">
              {t('reportPerson')}
            </label>
            <textarea
              id="report-description"
              value={description}
              maxLength={1000}
              rows={4}
              onChange={(event) => setDescription(event.target.value)}
              className="rounded-lg border border-input bg-background px-3 py-2 text-lg text-foreground"
            />
          </div>
          <div className="flex gap-3">
            <Button type="submit">{t('reportPerson')}</Button>
            <Button type="button" variant="outline" onClick={() => setIsReporting(false)}>
              {t('cancel')}
            </Button>
          </div>
        </form>
      ) : (
        <Button variant="outline" onClick={() => setIsReporting(true)}>
          {t('reportPerson')}
        </Button>
      )}
    </section>
  )
}
