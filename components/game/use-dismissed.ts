'use client'

import { useCallback, useSyncExternalStore } from 'react'

const EVENT = 'motivation:dismissed'

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb)
  window.addEventListener('storage', cb)
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener('storage', cb)
  }
}

/** A card dismissed on this device, keyed (e.g. by day). Server render: not dismissed. */
export function useDismissed(key: string): [boolean, () => void] {
  const dismissed = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return window.localStorage.getItem(key) === '1'
      } catch {
        return false
      }
    },
    () => false
  )
  const dismiss = useCallback(() => {
    try {
      window.localStorage.setItem(key, '1')
    } catch {
      // Private mode: the card simply comes back next load.
    }
    window.dispatchEvent(new Event(EVENT))
  }, [key])
  return [dismissed, dismiss]
}
