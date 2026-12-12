'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  abandonProgram as abandonProgramAction,
  archiveHabit,
  createHabit,
  startProgram as startProgramAction,
  updateHabit,
  upsertDailyLog,
  type HabitInput,
} from '@/app/dashboard/actions'
import { activeHabitsOn, addDays, computeGameState, questXp } from '@/lib/game'
import { bonusXp, lifetimeTotals, questBonus, seasonAnchor, seasonFor } from '@/lib/character'
import { perkEffects, rollBonusXp, rollOutcome } from '@/lib/trailcraft'
import { trophyXpByDay } from '@/lib/deeds'
import { completionsFromLog, demoHabits, entryFor, legacyLogFields, localHabit, localProgram } from '@/lib/quests'
import { useLocalHabitImport } from './use-local-habit-import'
import { useOfflineQuests } from './use-offline-quests'
import { sayAmbient } from './ambient'
import type { DailyLog } from '@/types/habit'
import type {
  DayCompletions,
  GameData,
  GameState,
  Habit,
  ProfileSettings,
  Program,
  ProgramMode,
  QuestEntry,
} from '@/types/game'

export const DEFAULT_PROFILE: ProfileSettings = { swornFoes: [], homeGrounds: ['hearth'], hudMode: 'full', textScale: 100, perks: [], perksRespecOn: null }

/** db: saved to the new tables. demo: in memory. legacy: migration 004 not run yet. */
export type GameMode = 'db' | 'demo' | 'legacy'

interface UseGameArgs {
  initial: GameData | null
  isDemo?: boolean
  selectedDate: string
  today: string
  log: DailyLog
  onLogChange: (log: DailyLog) => void
}

export interface Game {
  mode: GameMode
  state: GameState
  /** Every habit, archived ones included. */
  habits: Habit[]
  data: GameData
  /** Per-day summaries with the selected day's live ticks applied. */
  summaries: GameData['summaries']
  profile: ProfileSettings
  season: { number: number; start: string; end: string }
  /** Lifetime completions per habit, before the selected day. */
  pastTotals: Record<string, number>
  /** Character bonus XP a quest pays if ticked on the selected day. */
  bonusFor: (habit: Habit) => number
  setData: React.Dispatch<React.SetStateAction<GameData>>
  quests: Habit[]
  completions: DayCompletions
  /** The day on screen (its ticks are `completions`). */
  selectedDate: string
  saveError: string | null
  /** Quest ticks saved on this device, waiting for a connection. */
  offlinePending: number
  setEntry: (habit: Habit, entry: QuestEntry) => void
  addHabit: (input: HabitInput) => Promise<void>
  editHabit: (habit: Habit, input: HabitInput) => Promise<void>
  removeHabit: (habit: Habit) => Promise<void>
  startProgram: (mode: ProgramMode) => Promise<void>
  abandonProgram: () => Promise<void>
}

function localData(today: string, log: DailyLog): GameData {
  const habits = demoHabits(today)
  return { habits, summaries: {}, programs: [], dayCompletions: completionsFromLog(habits, log) }
}

export function useGame({ initial, isDemo, selectedDate, today, log, onLogChange }: UseGameArgs): Game {
  const mode: GameMode = isDemo ? 'demo' : initial ? 'db' : 'legacy'
  const [data, setData] = useState<GameData>(() => initial ?? localData(today, log))
  const [saveError, setSaveError] = useState<string | null>(null)
  const logRef = useRef(log)
  useEffect(() => {
    logRef.current = log
  }, [log])
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  const { pending: offlinePending, submit: submitTick } = useOfflineQuests(mode === 'db')

  /** Runs saves one at a time so quick taps land in order. */
  const save = useCallback((job: () => Promise<unknown>) => {
    queue.current = queue.current
      .then(job)
      .then(() => setSaveError(null))
      .catch(() => setSaveError('Could not save. Check your connection and try again.'))
  }, [])

  const quests = useMemo(() => activeHabitsOn(data.habits, selectedDate), [data.habits, selectedDate])

  // Built-in habits read their state from the daily log, so a change made
  // anywhere else (e.g. Garmin sync) shows up here too.
  const completions = useMemo(() => {
    const fromLog = completionsFromLog(data.habits, log)
    const out: DayCompletions = { ...data.dayCompletions }
    for (const h of data.habits) {
      if (!h.legacy_key) continue
      if (fromLog[h.id]) out[h.id] = fromLog[h.id]
      else delete out[h.id]
    }
    return out
  }, [data.habits, data.dayCompletions, log])

  const profile = data.profile ?? DEFAULT_PROFILE
  const pastTotals = useMemo(
    () => lifetimeTotals(data.habits, (data.history?.completions ?? []).filter((r) => r.date !== selectedDate)),
    [data.habits, data.history, selectedDate]
  )
  const rollDay = data.trail?.days[selectedDate]
  const roll = useMemo(
    () =>
      rollDay?.roll
        ? rollOutcome({ natural: rollDay.roll, modifier: rollDay.modifier, rerolls: rollDay.rerolls, habits: data.habits, date: selectedDate })
        : null,
    [rollDay, data.habits, selectedDate]
  )
  const bonusFor = useCallback(
    (h: Habit) => bonusXp(questBonus(h, profile, pastTotals[h.id] ?? 0)) + rollBonusXp(roll, h),
    [profile, pastTotals, roll]
  )

  // The day's summary always follows the entries on screen. Optional
  // quests earn XP but are not "done" for the day's bar.
  const summaries = useMemo(() => {
    let done = 0
    let baseXp = 0
    for (const h of quests) {
      const e = entryFor(completions, h.id)
      if (e.done) {
        if (!h.optional) done += 1
        baseXp += questXp(h, e.count, bonusFor(h))
      }
    }
    return { ...data.summaries, [selectedDate]: { done, baseXp } }
  }, [data.summaries, completions, quests, selectedDate, bonusFor])

  const season = useMemo(
    () => seasonFor(seasonAnchor(data.programs, Object.keys(summaries), today), today),
    [data.programs, summaries, today]
  )

  const state = useMemo(
    () => {
      const fx = perkEffects(profile.perks)
      return computeGameState({
        habits: data.habits,
        summaries,
        programs: data.programs,
        today,
        seasonStart: season.start,
        tuning: { maxFreezes: fx.maxFreezes, recoverDays: fx.recoverDays },
        extraXp: trophyXpByDay(data.feats?.trophies ?? []),
      })
    },
    [data.habits, data.programs, summaries, today, season.start, profile.perks, data.feats]
  )

  const setEntry = useCallback(
    (habit: Habit, entry: QuestEntry) => {
      // Un-ticking a past day is an honest correction: a Heart act.
      if (!entry.done && completions[habit.id]?.done && selectedDate < today) sayAmbient('untick')
      setData((d) => ({ ...d, dayCompletions: { ...d.dayCompletions, [habit.id]: entry } }))
      let nextLog = logRef.current
      if (habit.legacy_key) {
        nextLog = { ...nextLog, ...legacyLogFields(habit.legacy_key, entry) }
        logRef.current = nextLog
        onLogChange(nextLog)
      }
      if (mode === 'db') save(() => submitTick(habit.id, selectedDate, entry))
      else if (mode === 'legacy' && habit.legacy_key) save(() => upsertDailyLog(selectedDate, nextLog))
    },
    [mode, onLogChange, save, selectedDate, submitTick, completions, today]
  )

  useLocalHabitImport(mode === 'db', selectedDate, today, setData)

  const addHabit = useCallback(
    async (input: HabitInput) => {
      const habit: Habit =
        mode === 'db'
          ? await createHabit(input, today)
          : localHabit(input, today, 100 + data.habits.length)
      setData((d) => ({ ...d, habits: [...d.habits, habit] }))
    },
    [mode, today, data.habits.length]
  )

  const editHabit = useCallback(
    async (habit: Habit, input: HabitInput) => {
      const next: Habit =
        mode === 'db'
          ? await updateHabit(habit.id, input)
          : {
              ...habit,
              name: input.name,
              time_of_day: input.timeOfDay,
              type: input.type,
              ...(input.domain !== undefined ? { domain: input.domain } : {}),
              ...(input.tags !== undefined ? { tags: input.tags } : {}),
            }
      setData((d) => ({ ...d, habits: d.habits.map((h) => (h.id === habit.id ? next : h)) }))
    },
    [mode]
  )

  const removeHabit = useCallback(
    async (habit: Habit) => {
      if (mode === 'db') await archiveHabit(habit.id, today)
      setData((d) => ({
        ...d,
        habits: d.habits.map((h) => (h.id === habit.id ? { ...h, archived_on: today } : h)),
      }))
    },
    [mode, today]
  )

  const startProgram = useCallback(
    async (programMode: ProgramMode) => {
      const current = state.program
      const finished =
        current?.completed && current.completedOn ? { id: current.id, completedOn: current.completedOn } : undefined
      const program: Program =
        mode === 'db'
          ? await startProgramAction(programMode, today, finished)
          : localProgram(programMode, today)
      setData((d) => ({
        ...d,
        programs: [
          ...d.programs.map((p): Program => {
            if (p.status !== 'active') return p
            return finished && p.id === finished.id
              ? { ...p, status: 'completed', ended_on: finished.completedOn }
              : { ...p, status: 'abandoned', ended_on: addDays(today, -1) }
          }),
          program,
        ],
      }))
    },
    [mode, state.program, today]
  )

  const abandonProgram = useCallback(async () => {
    const id = state.program?.id
    if (!id) return
    if (mode === 'db') await abandonProgramAction(id, today)
    setData((d) => ({
      ...d,
      programs: d.programs.map((p): Program =>
        p.id === id ? { ...p, status: 'abandoned', ended_on: addDays(today, -1) } : p
      ),
    }))
  }, [mode, state.program?.id, today])

  return {
    selectedDate,
    mode,
    state,
    habits: data.habits,
    data,
    profile,
    season,
    pastTotals,
    bonusFor,
    summaries,
    setData,
    quests,
    completions,
    saveError,
    offlinePending,
    setEntry,
    addHabit,
    editHabit,
    removeHabit,
    startProgram,
    abandonProgram,
  }
}
