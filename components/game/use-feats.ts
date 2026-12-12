'use client'

import { useCallback, useMemo, useState } from 'react'
import { claimTrophy } from '@/app/dashboard/actions'
import { addDays } from '@/lib/game'
import { CHARACTER } from '@/lib/character'
import {
  DEEDS_RULES,
  computeDeeds,
  deedsEarnedBetween,
  seasonRecap,
  trialFor,
  type Deed,
  type EarnedDeed,
  type SeasonRecap,
  type Trial,
} from '@/lib/deeds'
import type { FeatsData } from '@/types/game'
import type { Character } from './use-character'
import type { Game } from './use-game'

export interface Feats {
  enabled: boolean
  trial: Trial | null
  /** This week's Trophy, once claimed. */
  claimed: boolean
  trophies: FeatsData['trophies']
  deeds: Deed[]
  /** Deeds and tiers reached today. */
  deedsToday: EarnedDeed[]
  /** The season that just ended, if there is one. */
  lastSeason: SeasonRecap | null
  busy: boolean
  error: string | null
  claim: () => Promise<void>
}

const EMPTY: FeatsData = { trophies: [], deeds: {} }

/** Weekly Trial, Trophies, deeds and the last season's recap. */
export function useFeats(game: Game, character: Character, today: string): Feats {
  const { data, setData, mode, state, season, summaries } = game
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const feats = data.feats ?? EMPTY
  const enabled = mode === 'demo' || (mode === 'db' && !!data.feats)

  const trial = useMemo(
    () => trialFor({ habits: data.habits, completions: character.history, summaries, today }),
    [data.habits, character.history, summaries, today]
  )
  const claimed = !!trial && feats.trophies.some((t) => t.weekStart === trial.weekStart)

  const deedInput = useMemo(
    () => ({
      habits: data.habits,
      completions: character.history,
      countedDays: state.countedDays,
      programsCompleted: state.programsCompleted,
      trophies: feats.trophies,
      oneOffs: feats.deeds,
    }),
    [data.habits, character.history, state.countedDays, state.programsCompleted, feats]
  )
  const deeds = useMemo(() => computeDeeds(deedInput), [deedInput])
  const deedsToday = useMemo(() => deedsEarnedBetween(deeds, today, today), [deeds, today])

  const lastSeason = useMemo(() => {
    if (season.number < 2) return null
    const prev = {
      number: season.number - 1,
      start: addDays(season.start, -CHARACTER.seasonDays),
      end: addDays(season.start, -1),
    }
    return seasonRecap({ ...deedInput, season: prev, deeds })
  }, [season, deedInput, deeds])

  const claim = useCallback(async () => {
    if (!trial?.done || claimed) return
    setBusy(true)
    setError(null)
    try {
      const trophy =
        mode === 'db'
          ? await claimTrophy(today)
          : { weekStart: trial.weekStart, trial: trial.key, on: today, xp: DEEDS_RULES.trophyXp }
      setData((d) => {
        const cur = d.feats ?? EMPTY
        if (cur.trophies.some((t) => t.weekStart === trophy.weekStart)) return d
        return { ...d, feats: { ...cur, trophies: [...cur.trophies, trophy] } }
      })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not claim the Trophy')
    } finally {
      setBusy(false)
    }
  }, [trial, claimed, mode, today, setData])

  return { enabled, trial, claimed, trophies: feats.trophies, deeds, deedsToday, lastSeason, busy, error, claim }
}
