import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { de } from './de'
import { en, type Messages } from './en'
import { initialLocale, intlLocale, locales, saveLocale, type Locale } from './locale'

const dictionaries: Record<Locale, Messages> = { de, en }

export const dateTimeFormat = { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' } as const

function createI18n(locale: Locale, setLocale: (locale: Locale) => void) {
  const tag = intlLocale[locale]
  return {
    locale,
    setLocale,
    t: dictionaries[locale],
    formatDate: (value: string | number | Date, options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }) =>
      new Intl.DateTimeFormat(tag, options).format(new Date(value)),
    formatNumber: (value: number, options?: Intl.NumberFormatOptions) => new Intl.NumberFormat(tag, options).format(value),
  }
}

export type I18n = ReturnType<typeof createI18n>
const I18nContext = createContext<I18n | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState(initialLocale)
  useEffect(() => { document.documentElement.lang = locale }, [locale])
  const value = useMemo(() => createI18n(locale, next => {
    saveLocale(next)
    setLocaleState(next)
  }), [locale])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n must be used inside I18nProvider.')
  return value
}

export function LanguageSelect() {
  const { locale, setLocale, t } = useI18n()
  return <select className="language-select" aria-label={t.language.label} value={locale}
    onChange={event => setLocale(event.target.value as Locale)}>
    {locales.map(item => <option key={item} value={item} lang={item}>{t.language[item]}</option>)}
  </select>
}
