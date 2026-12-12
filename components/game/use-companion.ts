'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { getHeartBand, openCompanionDay, saveCompanionName } from '@/app/dashboard/actions'
import { addDays } from '@/lib/game'
import {
  AMBIENT,
  COMPANION,
  cleanCompanionName,
  guardedYesterday,
  knowsTrick,
  petResponse,
  scoutQuest,
  wearsSunglasses,
  type AmbientKey,
  type PetMotion,
  type Trick,
} from '@/lib/companion'
import { AMBIENT_EVENT } from './ambient'
import type { Game } from './use-game'
import type { CompanionData, Habit } from '@/types/game'

const DEMO_COMPANION: CompanionData = { name: COMPANION.defaultName, heartBand: 2, trinkets: [], enabled: false }
/** Wait for the debounced save behind a Heart act before re-reading Heart. */
const HEART_REFRESH_MS = 1500
const PET_MS = 2400
const AMBIENT_MS = 3500

export interface Companion {
  name: string
  enabled: boolean
  trinkets: CompanionData['trinkets']
  knows: Record<Trick, boolean>
  /** Trinket Karma brought this morning, until dismissed. */
  gift: string | null
  dismissGift: () => void
  /** Scout: tomorrow's first quest (Bond 10+). */
  scout: Habit | null
  /** Guard: a freeze saved the streak last night (Bond 15+). */
  guarded: boolean
  sunglasses: boolean
  pet: { motion: PetMotion; line: string; n: number } | null
  petKarma: () => void
  ambient: string | null
  rename: (name: string) => Promise<void>
}

export function useCompanion(game: Game, bond: number, today: string): Companion {
  const { data, setData, mode, state } = game
  const db = mode === 'db'
  const companion = data.companion ?? DEMO_COMPANION
  const [gift, setGift] = useState<string | null>(null)
  const [pet, setPet] = useState<Companion['pet']>(null)
  const [ambient, setAmbient] = useState<string | null>(null)
  const timers = useRef<{ pet?: ReturnType<typeof setTimeout>; ambient?: ReturnType<typeof setTimeout> }>({})

  const setCompanion = useCallback(
    (patch: Partial<CompanionData>) =>
      setData((d) => ({ ...d, companion: { ...(d.companion ?? DEMO_COMPANION), ...patch } })),
    [setData]
  )

  // First open of the day: did Karma bring something? Rolled once, on the server.
  const opened = useRef<string | null>(null)
  useEffect(() => {
    if (!db || !companion.enabled || opened.current === today) return
    opened.current = today
    openCompanionDay(today)
      .then((key) => {
        if (!key) return
        setData((d) => {
          const c = d.companion ?? DEMO_COMPANION
          if (c.trinkets.some((t) => t.key === key)) return d
          return { ...d, companion: { ...c, trinkets: [...c.trinkets, { key, foundAt: new Date().toISOString() }] } }
        })
        const seen = `karma-gift-seen:${today}`
        if (localStorage.getItem(seen) !== key) setGift(key)
      })
      .catch(() => {})
  }, [db, companion.enabled, today, setData])

  const dismissGift = useCallback(() => {
    if (gift) localStorage.setItem(`karma-gift-seen:${today}`, gift)
    setGift(null)
  }, [gift, today])

  // Heart acts anywhere in the app: show the line, then re-read the band.
  useEffect(() => {
    let refresh: ReturnType<typeof setTimeout> | undefined
    function onAct(e: Event) {
      const key = (e as CustomEvent<AmbientKey>).detail
      setAmbient(AMBIENT[key])
      clearTimeout(timers.current.ambient)
      timers.current.ambient = setTimeout(() => setAmbient(null), AMBIENT_MS)
      if (!db) return
      clearTimeout(refresh)
      refresh = setTimeout(() => {
        getHeartBand().then((heartBand) => setCompanion({ heartBand })).catch(() => {})
      }, HEART_REFRESH_MS)
    }
    window.addEventListener(AMBIENT_EVENT, onAct)
    return () => {
      window.removeEventListener(AMBIENT_EVENT, onAct)
      clearTimeout(refresh)
    }
  }, [db, setCompanion])

  useEffect(() => {
    const t = timers.current
    return () => {
      clearTimeout(t.pet)
      clearTimeout(t.ambient)
    }
  }, [])

  const petKarma = useCallback(() => {
    const r = petResponse(companion.heartBand, companion.name)
    setPet((p) => ({ ...r, n: (p?.n ?? 0) + 1 }))
    clearTimeout(timers.current.pet)
    timers.current.pet = setTimeout(() => setPet(null), PET_MS)
    if ('vibrate' in navigator && !matchMedia('(prefers-reduced-motion: reduce)').matches) navigator.vibrate?.(15)
  }, [companion.heartBand, companion.name])

  const rename = useCallback(
    async (raw: string) => {
      const name = cleanCompanionName(raw)
      setCompanion({ name })
      if (db && companion.enabled) await saveCompanionName(name)
    },
    [db, companion.enabled, setCompanion]
  )

  const knows = { fetch: knowsTrick(bond, 'fetch'), scout: knowsTrick(bond, 'scout'), guard: knowsTrick(bond, 'guard') }
  const steps = data.habits.find((h) => h.legacy_key === 'habit_10k_steps')

  return {
    name: companion.name,
    // Demo renames locally; legacy mode (no game tables) cannot save.
    enabled: db ? companion.enabled : mode === 'demo',
    trinkets: companion.trinkets,
    knows,
    gift,
    dismissGift,
    scout: knows.scout ? scoutQuest(data.habits, addDays(today, 1)) : null,
    guarded: knows.guard && guardedYesterday(state.frozenDays, today),
    sunglasses: wearsSunglasses(data.history?.completions ?? [], steps?.id ?? null, today),
    pet,
    petKarma,
    ambient,
    rename,
  }
}
