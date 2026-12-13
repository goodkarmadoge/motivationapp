'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { saveDisplaySettings, saveSwornFoes, setHabitTags, syncHomeGrounds } from '@/app/dashboard/actions'
import {
  computeBond,
  traitRatings,
  historyWithDay,
  homeGroundsForLevel,
  lifetimeTotals,
  masteryLevel,
  masteryToNext,
  normalizeTag,
  rankFor,
  slotsForLevel,
  type Attribute,
  type TraitRating,
} from '@/lib/character'
import type { Game } from './use-game'
import type { Habit, HudMode, ProfileSettings, TextScale } from '@/types/game'

export interface MasteryEntry {
  habit: Habit
  total: number
  level: number
  toNext: number | null
}

export interface Character {
  /** Form: each trait 1–20 over the last 66 days. */
  attributes: Record<Attribute, number>
  /** Lifetime rating, this week's gain and form per trait. */
  ratings: Record<Attribute, TraitRating>
  /** Walk Karma, 1–20: Karma's gift luck. */
  bond: number
  rank: ReturnType<typeof rankFor>
  mastery: MasteryEntry[]
  slots: number
  /** Every done quest, with the selected day as it is on screen. */
  history: { habitId: string; date: string; count: number | null }[]
  profile: ProfileSettings
  error: string | null
  setSwornFoes: (foes: string[]) => Promise<void>
  setDisplay: (hudMode: HudMode, textScale: TextScale) => Promise<void>
  setTags: (habit: Habit, tags: string[]) => Promise<void>
}

/** Everything the Hero tab shows, derived from the game data on screen. */
export function useCharacter(game: Game, selectedDate: string, today: string): Character {
  const { data, setData, profile, mode, state, completions } = game
  const [error, setError] = useState<string | null>(null)
  const db = mode === 'db'

  const rows = useMemo(
    () => historyWithDay(data.history?.completions ?? [], selectedDate, completions),
    [data.history, selectedDate, completions]
  )

  const { ratings, attributes, bond } = useMemo(() => {
    const input = {
      habits: data.habits,
      completions: rows,
      weekly: data.history?.weekly ?? [],
      reflectionDays: data.history?.reflectionDays ?? [],
      today,
    }
    const ratings = traitRatings(input)
    const attributes = Object.fromEntries(Object.entries(ratings).map(([k, r]) => [k, r.score])) as Record<Attribute, number>
    return { ratings, attributes, bond: computeBond(input) }
  }, [data.habits, data.history, rows, today])

  const mastery = useMemo(() => {
    const totals = lifetimeTotals(data.habits, rows)
    return data.habits
      .filter((h) => h.archived_on === null || (totals[h.id] ?? 0) > 0)
      .map((habit) => {
        const total = totals[habit.id] ?? 0
        return { habit, total, level: masteryLevel(total), toNext: masteryToNext(total) }
      })
      .sort((a, b) => b.total - a.total || a.habit.sort_order - b.habit.sort_order)
  }, [data.habits, rows])

  const setProfile = useCallback(
    (patch: Partial<ProfileSettings>) =>
      setData((d) => ({ ...d, profile: { ...(d.profile ?? profile), ...patch } })),
    [setData, profile]
  )

  // Home Grounds follow the level (Hearth, then Court at 6). Store them
  // when a new one is earned so the server prices quests the same way.
  const earned = homeGroundsForLevel(state.level)
  const earnedKey = earned.join(',')
  useEffect(() => {
    if (earnedKey === profile.homeGrounds.join(',')) return
    setProfile({ homeGrounds: earnedKey.split(',') as ProfileSettings['homeGrounds'] })
    if (db) syncHomeGrounds(today).catch(() => setError('Could not save your Home Ground.'))
  }, [earnedKey, profile.homeGrounds, setProfile, db, today])

  const slots = slotsForLevel(state.level)

  const run = useCallback(async (job: () => Promise<void>) => {
    try {
      await job()
      setError(null)
    } catch {
      setError('Could not save. Check your connection and try again.')
    }
  }, [])

  const setSwornFoes = useCallback(
    (foes: string[]) =>
      run(async () => {
        const clean = db
          ? await saveSwornFoes(foes, today)
          : [...new Set(foes.map(normalizeTag).filter(Boolean))].slice(0, slots)
        setProfile({ swornFoes: clean })
      }),
    [run, db, today, slots, setProfile]
  )

  const setDisplay = useCallback(
    (hudMode: HudMode, textScale: TextScale) =>
      run(async () => {
        setProfile({ hudMode, textScale })
        if (db) await saveDisplaySettings(hudMode, textScale)
      }),
    [run, db, setProfile]
  )

  const setTags = useCallback(
    (habit: Habit, tags: string[]) =>
      run(async () => {
        const clean = db ? await setHabitTags(habit.id, tags) : tags.map(normalizeTag).filter(Boolean)
        setData((d) => ({ ...d, habits: d.habits.map((h) => (h.id === habit.id ? { ...h, tags: clean } : h)) }))
      }),
    [run, db, setData]
  )

  return {
    attributes,
    ratings,
    bond,
    rank: rankFor(state.seasonXp),
    mastery,
    slots,
    history: rows,
    profile,
    error,
    setSwornFoes,
    setDisplay,
    setTags,
  }
}
