import { useState } from 'react'
import { demoSchema } from './demo-schema'
import { createDemo } from './demo'
import type { Activity, DemoState } from './model'
import type { Locale } from './i18n/locale'

const storageKey = 'pitlane.demo.v1'
export type StoreError = '' | 'loadFailed' | 'saveFailed'

function readDemo(locale: Locale): { data: DemoState; error: StoreError } {
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw) {
      const data = demoSchema.parse(JSON.parse(raw))
      return { data, error: '' }
    }
    const data = createDemo(locale)
    localStorage.setItem(storageKey, JSON.stringify(data))
    return { data, error: '' }
  } catch {
    return { data: createDemo(locale), error: 'loadFailed' }
  }
}

/** The locale only chooses the language of freshly created seed data. */
export function useDemo(locale: Locale) {
  const [state, setState] = useState(() => readDemo(locale))

  function save(data: DemoState, activity?: Omit<Activity, 'at' | 'id'>) {
    const next = activity ? {
      ...data,
      activity: [{ ...activity, id: crypto.randomUUID(), at: new Date().toISOString() }, ...data.activity].slice(0, 50),
    } : data
    let error: StoreError = ''
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      error = 'saveFailed'
    }
    setState({ data: next, error })
  }

  return { ...state, save }
}
