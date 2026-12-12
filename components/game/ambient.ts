'use client'

import type { AmbientKey } from '@/lib/companion'

/** Window event carrying a Heart act, so any tab can report one. */
export const AMBIENT_EVENT = 'companion:ambient'

/** Reports a Heart act. The ambient line shows it once and Heart is re-read. */
export function sayAmbient(key: AmbientKey): void {
  window.dispatchEvent(new CustomEvent<AmbientKey>(AMBIENT_EVENT, { detail: key }))
}
