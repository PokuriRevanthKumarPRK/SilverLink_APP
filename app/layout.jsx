import { Atkinson_Hyperlegible } from 'next/font/google'
import { cookies } from 'next/headers'
import { I18nProvider } from '@/components/i18n-provider'
import { LOCALE_COOKIE, normaliseLocale } from '@/lib/locale'
import './globals.css'

const atkinson = Atkinson_Hyperlegible({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-atkinson',
})

export const metadata = {
  title: 'SilverLink - Friendship for people aged 65 and above',
  description:
    'SilverLink helps people aged 65 and above make friends through video conversations with people who share their interests.',
  applicationName: 'SilverLink',
}

export const viewport = {
  themeColor: '#1f3a68',
  width: 'device-width',
  initialScale: 1,
}

export default async function RootLayout({ children }) {
  const cookieStore = await cookies()
  const locale = normaliseLocale(cookieStore.get(LOCALE_COOKIE)?.value)

  return (
    <html lang={locale} className={atkinson.variable} data-text-size="normal">
      <body>
        <I18nProvider locale={locale}>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-foreground"
          >
            Skip to main content
          </a>
          {children}
        </I18nProvider>
      </body>
    </html>
  )
}
