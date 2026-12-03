import Link from 'next/link'
import { startDemoSession } from '@/app/actions/demo'
import { Button } from '@/components/ui/button'
import { translate } from '@/lib/i18n/messages'
import { currentLocale } from '@/lib/server/session'

export default async function LandingPage() {
  const locale = await currentLocale()
  const t = (key) => translate(locale, key)

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <main id="main" className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-8 px-6 py-16">
        <p className="text-lg font-bold text-primary">{t('appName')}</p>
        <h1 className="text-balance text-4xl font-bold leading-tight text-foreground md:text-5xl">
          {t('welcomeTitle')}
        </h1>
        <p className="text-pretty text-xl leading-relaxed text-foreground">{t('welcomeBody')}</p>
        <p className="text-lg leading-relaxed text-muted-foreground">{t('tagline')}</p>

        <div className="flex flex-col gap-4 sm:flex-row">
          <Link
            href="/sign-up"
            className="inline-flex items-center justify-center rounded-xl bg-primary px-8 py-4 text-xl font-bold text-primary-foreground"
          >
            {t('signUp')}
          </Link>
          <Link
            href="/sign-in"
            className="inline-flex items-center justify-center rounded-xl border border-border bg-card px-8 py-4 text-xl font-bold text-foreground"
          >
            {t('signIn')}
          </Link>
        </div>

        <section aria-labelledby="demo-heading" className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-6">
          <h2 id="demo-heading" className="text-2xl font-bold text-foreground">
            {t('demoAccount')}
          </h2>
          <p className="text-lg leading-relaxed text-foreground">{t('demoNotice')}</p>
          <form action={startDemoSession}>
            <Button type="submit" variant="secondary" size="lg">
              {t('demoAccount')}
            </Button>
          </form>
        </section>
      </main>
    </div>
  )
}
