'use client'

import { useCallback, useMemo, useState } from 'react'
import { rerollToday, respecPerks, rollToday, savePerks } from '@/app/dashboard/actions'
import { addDays, dayTarget, requiredHabitsOn } from '@/lib/game'
import {
  TRAILCRAFT,
  canRespec,
  freeRerollsLeft,
  rollModifiers,
  rollOutcome,
  sparksHeld,
  type RollModifier,
  type RollOutcome,
} from '@/lib/trailcraft'
import { reloadIfStale } from '@/lib/stale-client'
import type { TrailDay } from '@/types/game'
import type { Game } from './use-game'

export interface Trail {
  /** False before migration 009 (or with no game tables). */
  enabled: boolean
  day: TrailDay | null
  outcome: RollOutcome | null
  /** Modifiers that apply today; after the roll, the stored total wins. */
  modifiers: RollModifier[]
  sparks: number
  freeRerolls: number
  canRespec: boolean
  busy: boolean
  error: string | null
  roll: () => Promise<void>
  reroll: (free: boolean) => Promise<void>
  learn: (perks: string[]) => Promise<void>
  respec: () => Promise<void>
}

/** A server call that never answers (a dropped connection, a new deploy) gives up after this. */
const ACTION_TIMEOUT_MS = 12000
/** The die tumbles at least this long, so a fast answer still reads as a roll. */
const MIN_TUMBLE_MS = 650

function withTimeout<T>(p: Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('No answer from the trail. Tap to try again.')), ACTION_TIMEOUT_MS)
    p.then(
      (v) => {
        clearTimeout(timer)
        resolve(v)
      },
      (e) => {
        clearTimeout(timer)
        reject(e)
      }
    )
  })
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms))

function d20(): number {
  return 1 + Math.floor(Math.random() * TRAILCRAFT.die)
}

/** Today's d20, Sparks and perks. Demo mode rolls in memory. */
export function useTrail(game: Game, today: string): Trail {
  const { data, setData, mode, profile, season, summaries } = game
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const local = mode === 'demo'
  const enabled = local || (mode === 'db' && !!data.trail?.enabled)
  const days = useMemo(() => data.trail?.days ?? {}, [data.trail])
  const day = days[today] ?? null

  const completions = useMemo(() => data.history?.completions ?? [], [data.history])
  const modifiers = useMemo(() => {
    const yesterday = addDays(today, -1)
    const done = new Set(completions.filter((c) => c.date === yesterday).map((c) => c.habitId))
    const total = requiredHabitsOn(data.habits, yesterday).length
    const counted = total > 0 && (summaries[yesterday]?.done ?? 0) >= dayTarget(total, false)
    return rollModifiers({ habits: data.habits, homeGrounds: profile.homeGrounds, yesterdayDone: done, yesterdayCounted: counted, today })
  }, [completions, data.habits, profile.homeGrounds, summaries, today])

  const outcome = useMemo(
    () =>
      day?.roll
        ? rollOutcome({ natural: day.roll, modifier: day.modifier, rerolls: day.rerolls, habits: data.habits, date: today })
        : null,
    [day, data.habits, today]
  )

  const sparks = useMemo(() => {
    const spent = Object.fromEntries(Object.entries(days).map(([d, v]) => [d, v.sparksSpent]))
    return sparksHeld({ habits: data.habits, completions, swornFoes: profile.swornFoes, homeGrounds: profile.homeGrounds, spent, today })
  }, [days, data.habits, completions, profile.swornFoes, profile.homeGrounds, today])

  const freeRerolls = freeRerollsLeft(
    profile.perks,
    Object.entries(days).filter(([, d]) => d.freeReroll).map(([d]) => d),
    today
  )

  const putDay = useCallback(
    (next: TrailDay) =>
      setData((d) => ({ ...d, trail: { enabled: true, days: { ...(d.trail?.days ?? {}), [today]: next } } })),
    [setData, today]
  )

  const run = useCallback(async (fn: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await withTimeout(fn())
    } catch (e) {
      if (reloadIfStale(e)) {
        setError('The app updated. Reloading…')
        return
      }
      setError(e instanceof Error ? e.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }, [])

  const roll = useCallback(
    () =>
      run(async () => {
        if (day?.roll) return
        const modifier = modifiers.reduce((s, m) => s + m.value, 0)
        const [next] = await Promise.all([
          local ? Promise.resolve({ roll: d20(), modifier, rerolls: 0, sparksSpent: 0, freeReroll: false }) : rollToday(today),
          pause(MIN_TUMBLE_MS),
        ])
        putDay(next)
      }),
    [run, day, modifiers, putDay, local, today]
  )

  const reroll = useCallback(
    (free: boolean) =>
      run(async () => {
        if (!day?.roll) return
        if (!local) {
          const [next] = await Promise.all([rerollToday(today, free), pause(MIN_TUMBLE_MS)])
          return putDay(next)
        }
        if (free ? freeRerolls < 1 : sparks < TRAILCRAFT.rerollCost) throw new Error('Nothing to spend')
        await pause(MIN_TUMBLE_MS)
        putDay({
          ...day,
          roll: d20(),
          rerolls: day.rerolls + 1,
          ...(free ? { freeReroll: true } : { sparksSpent: day.sparksSpent + TRAILCRAFT.rerollCost }),
        })
      }),
    [run, day, local, putDay, today, freeRerolls, sparks]
  )

  const setPerks = useCallback(
    (perks: string[], respecOn?: string) =>
      setData((d) => ({
        ...d,
        profile: { ...(d.profile ?? profile), perks, ...(respecOn ? { perksRespecOn: respecOn } : {}) },
      })),
    [setData, profile]
  )

  const learn = useCallback(
    (perks: string[]) =>
      run(async () => {
        setPerks(local ? perks : await savePerks(perks, today))
      }),
    [run, setPerks, local, today]
  )

  const respec = useCallback(
    () =>
      run(async () => {
        if (!local) await respecPerks(today)
        setPerks([], today)
      }),
    [run, setPerks, local, today]
  )

  return {
    enabled,
    day,
    outcome,
    modifiers,
    sparks,
    freeRerolls,
    canRespec: canRespec(profile.perksRespecOn, season.start),
    busy,
    error,
    roll,
    reroll,
    learn,
    respec,
  }
}
