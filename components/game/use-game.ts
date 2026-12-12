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
import { completionsFromLog, demoHabits, entryFor, legacyLogFields, localHabit, localProgram } from '@/lib/quests'
import { useLocalHabitImport } from './use-local-habit-import'
import { useOfflineQuests } from './use-offline-quests'
import type { DailyLog } from '@/types/habit'
import type { DayCompletions, GameData, GameState, Habit, Program, QuestEntry } from '@/types/game'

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
  quests: Habit[]
  completions: DayCompletions
  saveError: string | null
  /** Quest ticks saved on this device, waiting for a connection. */
  offlinePending: number
  setEntry: (habit: Habit, entry: QuestEntry) => void
  addHabit: (input: HabitInput) => Promise<void>
  editHabit: (habit: Habit, input: HabitInput) => Promise<void>
  removeHabit: (habit: Habit) => Promise<void>
  startProgram: (hardMode: boolean) => Promise<void>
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

  // The day's summary always follows the entries on screen.
  const summaries = useMemo(() => {
    let done = 0
    let baseXp = 0
    for (const h of quests) {
      const e = entryFor(completions, h.id)
      if (e.done) {
        done += 1
        baseXp += questXp(h, e.count)
      }
    }
    return { ...data.summaries, [selectedDate]: { done, baseXp } }
  }, [data.summaries, completions, quests, selectedDate])

  const state = useMemo(
    () => computeGameState({ habits: data.habits, summaries, programs: data.programs, today }),
    [data.habits, data.programs, summaries, today]
  )

  const setEntry = useCallback(
    (habit: Habit, entry: QuestEntry) => {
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
    [mode, onLogChange, save, selectedDate, submitTick]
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
          : { ...habit, name: input.name, time_of_day: input.timeOfDay, type: input.type }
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
    async (hardMode: boolean) => {
      const current = state.program
      const finished =
        current?.completed && current.completedOn ? { id: current.id, completedOn: current.completedOn } : undefined
      const program: Program =
        mode === 'db'
          ? await startProgramAction(hardMode, today, finished)
          : localProgram(hardMode, today)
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
    mode,
    state,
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
