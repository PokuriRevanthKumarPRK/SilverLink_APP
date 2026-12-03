'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useTranslation } from '@/components/i18n-provider'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'
import { LOCALES, LOCALE_COOKIE, LOCALE_NAMES } from '@/lib/locale'

const NAV_ITEMS = [
  { href: '/home', labelKey: 'navHome' },
  { href: '/connect', labelKey: 'navConnect' },
  { href: '/profile', labelKey: 'navProfile' },
]

export function SiteHeader() {
  const { t, locale } = useTranslation()
  const pathname = usePathname()
  const router = useRouter()

  async function signOut() {
    await createClient().auth.signOut()
    router.push('/')
    router.refresh()
  }

  function changeLocale(event) {
    document.cookie = `${LOCALE_COOKIE}=${event.target.value}; path=/; max-age=31536000; samesite=lax`
    router.refresh()
  }

  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4">
        <Link href="/home" className="text-2xl font-bold text-primary">
          {t('appName')}
        </Link>
        <nav aria-label="Main" className="flex flex-wrap items-center gap-2">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`rounded-lg px-4 py-2 text-lg font-bold ${
                  isActive ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-muted'
                }`}
              >
                {t(item.labelKey)}
              </Link>
            )
          })}
        </nav>
        <div className="flex items-center gap-2">
          <label htmlFor="language" className="sr-only">
            {t('languageLabel')}
          </label>
          <select
            id="language"
            value={locale}
            onChange={changeLocale}
            className="rounded-lg border border-input bg-background px-3 py-2 text-base text-foreground"
          >
            {LOCALES.map((code) => (
              <option key={code} value={code}>
                {LOCALE_NAMES[code]}
              </option>
            ))}
          </select>
          <Button type="button" variant="outline" onClick={signOut}>
            {t('signOut')}
          </Button>
        </div>
      </div>
    </header>
  )
}
