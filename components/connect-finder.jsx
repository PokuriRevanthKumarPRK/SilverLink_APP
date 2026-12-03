'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import { useTranslation } from '@/components/i18n-provider'
import { Button } from '@/components/ui/button'
import { fetcher, sendJson } from '@/lib/fetcher'

export function ConnectFinder() {
  const { t } = useTranslation()
  const router = useRouter()
  const [skippedIds, setSkippedIds] = useState([])
  const [invitedName, setInvitedName] = useState('')
  const [actionError, setActionError] = useState('')

  const suggestionUrl = `/api/connect/suggestion?skip=${skippedIds.join(',')}`
  const { data, error, isLoading, mutate } = useSWR(suggestionUrl, fetcher, { revalidateOnFocus: false })
  const candidate = data?.candidate ?? null

  async function connect() {
    setActionError('')
    const result = await sendJson('/api/matches', 'POST', { candidateId: candidate.id })
    if (!result.ok) {
      setActionError(t('errorGeneric'))
      return
    }
    if (result.data.match.status === 'accepted') {
      router.push(`/call/${result.data.match.id}`)
      return
    }
    setInvitedName(candidate.name)
  }

  function findAnother() {
    setInvitedName('')
    setSkippedIds([...skippedIds, candidate.id])
  }

  if (error) {
    return (
      <p role="alert" className="text-lg text-destructive">
        {t('errorGeneric')}
      </p>
    )
  }

  if (isLoading) {
    return (
      <p role="status" className="text-lg text-muted-foreground">
        {t('searchingA')}
      </p>
    )
  }

  if (!candidate) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-lg leading-relaxed text-muted-foreground">{t('noMatch')}</p>
        <Button size="lg" variant="outline" onClick={() => mutate()}>
          {t('retry')}
        </Button>
      </div>
    )
  }

  if (invitedName) {
    return (
      <div role="status" className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6">
        <p className="text-xl text-foreground">{t('waitingPartner', { name: invitedName })}</p>
        <Button size="lg" variant="outline" onClick={findAnother}>
          {t('findAnother')}
        </Button>
      </div>
    )
  }

  return (
    <article className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="flex size-16 shrink-0 items-center justify-center rounded-full text-3xl font-bold text-primary-foreground"
          style={{ backgroundColor: candidate.avatarColor }}
        >
          {candidate.name.charAt(0)}
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="text-3xl font-bold text-foreground">{t('matchTitle', { name: candidate.name })}</h2>
          {candidate.isDemo && <p className="text-base text-muted-foreground">{t('simulatedBadge')}</p>}
        </div>
      </div>

      {candidate.sharedInterests.length > 0 && (
        <p className="text-lg leading-relaxed text-foreground">
          {t('matchReason', { interests: candidate.sharedInterests.map((interest) => interest.name).join(', ') })}
        </p>
      )}

      {actionError && (
        <p role="alert" className="text-lg text-destructive">
          {actionError}
        </p>
      )}

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button size="lg" onClick={connect}>
          {t('acceptConnect')}
        </Button>
        <Button size="lg" variant="outline" onClick={findAnother}>
          {t('findAnother')}
        </Button>
      </div>
    </article>
  )
}
