import { AppShell } from '@/components/app-shell'
import { ConnectFinder } from '@/components/connect-finder'
import { requireOnboardedUser } from '@/lib/server/page-guard'
import { translate } from '@/lib/i18n/messages'
import { currentLocale } from '@/lib/server/session'

export default async function ConnectPage() {
  await requireOnboardedUser()
  const locale = await currentLocale()
  const t = (key) => translate(locale, key)

  return (
    <AppShell>
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <header className="flex flex-col gap-3">
          <h1 className="text-balance text-4xl font-bold text-foreground">{t('connectTitle')}</h1>
          <p className="text-lg leading-relaxed text-muted-foreground">{t('connectBody')}</p>
        </header>
        <ConnectFinder />
      </div>
    </AppShell>
  )
}
