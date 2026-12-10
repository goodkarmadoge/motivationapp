'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { TZ_COOKIE, todayISO } from '@/lib/habits'
import { saveProfileTimeZone } from '@/app/dashboard/actions'

const REFRESH_KEY = 'local-day-refresh'
const SAVED_KEY = 'local-day-saved-zone'

/**
 * Keeps the server's idea of "today" on the user's local calendar day.
 *
 * - Stores the browser's time zone in the tz cookie and, when signed in,
 *   on the profile (profiles.timezone), which the dashboard page reads
 *   to work out today. Pass `savedTimeZone` as undefined in demo mode.
 * - Refreshes if the page was rendered for another day: the first visit
 *   (no cookie yet, so the server guessed UTC), at local midnight, and
 *   when a tab left open overnight comes back into view.
 */
export function useLocalDay(serverToday: string, savedTimeZone?: string | null): void {
  const router = useRouter()

  useEffect(() => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    // IANA zone names (e.g. America/New_York) are cookie-safe as they are.
    if (zone && /^[A-Za-z0-9/_+-]+$/.test(zone)) {
      document.cookie = `${TZ_COOKIE}=${zone}; path=/; max-age=31536000; samesite=lax`
    }

    const check = () => {
      const local = todayISO()
      if (local === serverToday) return
      // Refresh once per mismatch, so a server that cannot honour the
      // zone never loops.
      const key = `${serverToday}>${local}`
      if (sessionStorage.getItem(REFRESH_KEY) === key) return
      sessionStorage.setItem(REFRESH_KEY, key)
      router.refresh()
    }
    if (savedTimeZone !== undefined && zone && zone !== savedTimeZone && sessionStorage.getItem(SAVED_KEY) !== zone) {
      // New device, travel or first sign-in: save, then re-check the day.
      // Tried once per session, so a missing profiles table is not retried on every load.
      sessionStorage.setItem(SAVED_KEY, zone)
      saveProfileTimeZone(zone).then(check, check)
    } else {
      check()
    }

    // Fire just after the next local midnight.
    const now = new Date()
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5)
    const timer = window.setTimeout(check, midnight.getTime() - now.getTime())

    const onVisible = () => {
      if (document.visibilityState === 'visible') check()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [serverToday, savedTimeZone, router])
}
