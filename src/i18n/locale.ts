export const locales = ['de', 'en'] as const
export type Locale = typeof locales[number]

export const intlLocale: Record<Locale, string> = { de: 'de-DE', en: 'en-US' }
export const localeStorageKey = 'pitlane.locale'

const isLocale = (value: unknown): value is Locale => locales.includes(value as Locale)

/** A saved choice wins. Otherwise English browsers get English and everyone else German. */
export function resolveLocale(saved: string | null | undefined, browserLanguage: string | undefined): Locale {
  if (isLocale(saved)) return saved
  const language = browserLanguage?.toLowerCase().split('-')[0]
  return isLocale(language) ? language : 'de'
}

export function initialLocale(): Locale {
  let saved: string | null = null
  try { saved = localStorage.getItem(localeStorageKey) } catch { /* storage can be blocked */ }
  return resolveLocale(saved, typeof navigator === 'undefined' ? undefined : navigator.language)
}

export function saveLocale(locale: Locale) {
  try { localStorage.setItem(localeStorageKey, locale) } catch { /* the choice then lasts for this tab only */ }
}
