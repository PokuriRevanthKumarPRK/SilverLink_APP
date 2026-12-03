import Link from 'next/link'
import { AppShell } from '@/components/app-shell'
import { MatchList } from '@/components/match-list'
import { requireOnboardedUser } from '@/lib/server/page-guard'
import { translate } from '@/lib/i18n/messages'
import { currentLocale } from '@/lib/server/session'

export default async function HomePage() {
  const { profile } = await requireOnboardedUser()
  const locale = await currentLocale()
  const t = (key, vars) => translate(locale, key, vars)
  const firstName = profile.display_name.split(' ')[0]

  return (
    <AppShell>
      <div className="flex flex-col gap-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-balance text-4xl font-bold text-foreground">{t('homeTitle', { name: firstName })}</h1>
          <Link
            href="/connect"
            className="inline-flex items-center justify-center rounded-xl bg-primary px-8 py-4 text-xl font-bold text-primary-foreground"
          >
            {t('connectTitle')}
          </Link>
        </div>
        <section aria-labelledby="connections-heading" className="flex flex-col gap-4">
          <h2 id="connections-heading" className="text-2xl font-bold text-foreground">
            {t('connectTitle')}
          </h2>
          <MatchList />
        </section>
      </div>
    </AppShell>
  )
}
