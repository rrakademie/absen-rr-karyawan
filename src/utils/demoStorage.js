import { useEffect, useState } from 'react'

export function useSyncedDemoState(storageKey, fallbackValue) {
  const [state, setState] = useState(() => {
    if (typeof window === 'undefined') return fallbackValue
    try {
      const raw = localStorage.getItem(storageKey)
      return raw ? JSON.parse(raw) : fallbackValue
    } catch {
      return fallbackValue
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state))
    } catch {
      // ignore storage quota errors in preview mode
    }
  }, [storageKey, state])

  return [state, setState]
}

