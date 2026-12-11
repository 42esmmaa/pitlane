import { useState } from 'react'
import { createDemo } from './demo'
import type { Activity, DemoState } from './model'

const storageKey = 'pitlane.demo.v1'

function readDemo(): { data: DemoState; error: string } {
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw) {
      const data: DemoState = JSON.parse(raw)
      if (![data.tickets, data.assets, data.onboardings, data.activity].every(Array.isArray)) throw new Error()
      return { data, error: '' }
    }
    const data = createDemo()
    localStorage.setItem(storageKey, JSON.stringify(data))
    return { data, error: '' }
  } catch {
    return { data: createDemo(), error: 'Saved demo data could not be loaded. A fresh demo is displayed.' }
  }
}

export function useDemo() {
  const [state, setState] = useState(readDemo)

  function save(data: DemoState, activity?: Omit<Activity, 'at' | 'id'>) {
    const next = activity ? {
      ...data,
      activity: [{ ...activity, id: crypto.randomUUID(), at: new Date().toISOString() }, ...data.activity].slice(0, 50),
    } : data
    let error = ''
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      error = 'Changes are visible in this tab, but browser storage could not save them.'
    }
    setState({ data: next, error })
  }

  return { ...state, save }
}
