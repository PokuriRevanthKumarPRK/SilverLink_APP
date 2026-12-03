export const LOCALES = ['en', 'zh', 'ms', 'ta']
export const DEFAULT_LOCALE = 'en'
export const LOCALE_COOKIE = 'silverlink_locale'

export const LOCALE_NAMES = {
  en: 'English',
  zh: '中文',
  ms: 'Bahasa Melayu',
  ta: 'தமிழ்',
}

export function normaliseLocale(value) {
  return LOCALES.includes(value) ? value : DEFAULT_LOCALE
}
