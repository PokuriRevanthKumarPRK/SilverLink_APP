'use client'

import Link from 'next/link'
import useSWR from 'swr'
import { useTranslation } from '@/components/i18n-provider'
import { Button } from '@/components/ui/button'
import { fetcher, sendJson } from '@/lib/fetcher'

export function MatchList() {
  const { t } = useTranslation()
  const { data, error, mutate } = useSWR('/api/matches', fetcher)

  async function respond(matchId, accepted) {
    await sendJson(`/api/matches/${matchId}`, 'PATCH', { accepted })
    mutate()
  }

  if (error) {
    return (
      <p role="alert" className="text-lg text-destructive">
        {t('errorGeneric')}
      </p>
    )
  }

  const matches = data?.matches ?? []
  if (data && matches.length === 0) {
    return <p className="text-lg leading-relaxed text-muted-foreground">{t('noConnections')}</p>
  }

  return (
    <ul className="flex flex-col gap-4">
      {matches.map((match) => (
        <li key={match.id} className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center gap-4">
            <span
              aria-hidden="true"
              className="flex size-14 shrink-0 items-center justify-center rounded-full text-2xl font-bold text-primary-foreground"
              style={{ backgroundColor: match.partner.avatarColor }}
            >
              {match.partner.name.charAt(0)}
            </span>
            <div className="flex flex-col gap-1">
              <h3 className="text-2xl font-bold text-foreground">{match.partner.name}</h3>
              {match.partner.isDemo && <p className="text-base text-muted-foreground">{t('simulatedBadge')}</p>}
            </div>
          </div>

          {match.sharedInterests.length > 0 && (
            <p className="text-lg text-foreground">
              <span className="font-bold">{t('sharedInterests')}: </span>
              {match.sharedInterests.map((interest) => interest.name).join(', ')}
            </p>
          )}

          {match.incoming && match.status === 'proposed' && (
            <div className="flex flex-col gap-3">
              <p className="text-lg text-foreground">{t('pendingFrom', { name: match.partner.name })}</p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button size="lg" onClick={() => respond(match.id, true)}>
                  {t('acceptInvite')}
                </Button>
                <Button size="lg" variant="outline" onClick={() => respond(match.id, false)}>
                  {t('declineInvite')}
                </Button>
              </div>
            </div>
          )}

          {!match.incoming && match.status === 'proposed' && (
            <p className="text-lg text-muted-foreground">{t('waitingPartner', { name: match.partner.name })}</p>
          )}

          {match.status === 'accepted' && (
            <Link
              href={`/call/${match.id}`}
              className="inline-flex items-center justify-center rounded-xl bg-primary px-6 py-4 text-xl font-bold text-primary-foreground sm:self-start"
            >
              {t('startCall')}
            </Link>
          )}
        </li>
      ))}
    </ul>
  )
}
