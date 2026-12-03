'use client'

import { createContext, useContext, useMemo } from 'react'
import { translate } from '@/lib/i18n/messages'

const I18nContext = createContext({ locale: 'en', t: (key, vars) => translate('en', key, vars) })

export function I18nProvider({ locale, children }) {
  const value = useMemo(
    () => ({ locale, t: (key, vars) => translate(locale, key, vars) }),
    [locale],
  )
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useTranslation() {
  return useContext(I18nContext)
}
