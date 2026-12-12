// Built-in habits and the mapping between habit rows and the legacy
// daily_logs columns. daily_logs still feeds the Insights tab, so every
// built-in habit is written to both places.

import { ALL_HABITS } from '@/lib/habits'
import type { DailyLog } from '@/types/habit'
import { RULES } from '@/lib/game'
import type { DayCompletions, Domain, Habit, Program, ProgramMode, QuestEntry } from '@/types/game'

export interface HabitSeed {
  legacy_key: string
  name: string
  icon_key: string
  time_of_day: Habit['time_of_day']
  type: Habit['type']
  sort_order: number
  domain: Domain
}

/** Domain of each built-in habit (also set by migration 006). */
export const BUILT_IN_DOMAINS: Record<string, Domain> = {
  habit_brew_coffee: 'hearth',
  habit_healthy_breakfast: 'hearth',
  habit_healthy_lunch: 'hearth',
  habit_cook_meal: 'hearth',
  habit_gym: 'court',
  habit_walk_karma: 'trail',
  habit_10k_steps: 'trail',
  habit_drink_water: 'trail',
  habit_focus_work: 'desk',
  habit_read_podcast: 'desk',
  habit_meditation: 'stillness',
}

/** The 11 built-in habits, in display order. */
export const DEFAULT_HABIT_SEEDS: HabitSeed[] = ALL_HABITS.map((h, i) => ({
  legacy_key: h.key,
  name: h.label,
  icon_key: h.key,
  time_of_day: h.session,
  type: h.subField?.type === 'count' ? 'count' : 'yes-no',
  sort_order: i,
  domain: BUILT_IN_DOMAINS[h.key],
}))

/** The optional game-day quest that feeds Devotion. Never part of the day's bar. */
export const DEVOTION_SEED = {
  legacy_key: null,
  name: 'Watched or followed the Warriors',
  icon_key: 'devotion',
  time_of_day: 'evening' as const,
  type: 'yes-no' as const,
  sort_order: 90,
  domain: 'devotion' as const,
  optional: true,
}

/** legacy habit key → its daily_logs count column, where one exists. */
export const LEGACY_COUNT_KEYS: Record<string, keyof DailyLog> = Object.fromEntries(
  ALL_HABITS.filter((h) => h.subField?.type === 'count').map((h) => [h.key, h.subField!.key])
)

/** daily_logs fields that mirror a quest entry for a built-in habit. */
export function legacyLogFields(legacyKey: string, entry: QuestEntry): Partial<DailyLog> {
  const fields: Record<string, unknown> = { [legacyKey]: entry.done }
  const countKey = LEGACY_COUNT_KEYS[legacyKey]
  if (countKey) fields[countKey] = entry.done ? entry.count : null
  return fields as Partial<DailyLog>
}

/** Habit rows for demo mode, which never touches the database. */
export function demoHabits(today: string): Habit[] {
  const builtIn: Habit[] = DEFAULT_HABIT_SEEDS.map((seed) => ({
    ...seed,
    id: `demo_${seed.legacy_key}`,
    xp_value: 10,
    active_from: today,
    archived_on: null,
    tags: [],
    optional: false,
  }))
  return [...builtIn, { ...DEVOTION_SEED, id: 'demo_devotion', xp_value: 10, active_from: today, archived_on: null, tags: [] }]
}

export const EMPTY_ENTRY: QuestEntry = { done: false, count: null }

export function entryFor(completions: DayCompletions, habitId: string): QuestEntry {
  return completions[habitId] ?? EMPTY_ENTRY
}

/** Quest entries implied by the legacy habit columns of a daily log. */
export function completionsFromLog(habits: Habit[], log: Partial<DailyLog>): DayCompletions {
  const out: DayCompletions = {}
  for (const h of habits) {
    if (!h.legacy_key) continue
    const done = !!log[h.legacy_key as keyof DailyLog]
    const countKey = LEGACY_COUNT_KEYS[h.legacy_key]
    const count = done && countKey ? ((log[countKey] as number | null) ?? null) : null
    if (done) out[h.id] = { done, count }
  }
  return out
}

/** A habit that lives only in memory (demo mode, or before migration 004). */
export function localHabit(
  input: { name: string; timeOfDay: Habit['time_of_day']; type: Habit['type'] },
  today: string,
  sortOrder: number
): Habit {
  return {
    id: `local_${Date.now()}`,
    legacy_key: null,
    icon_key: null,
    name: input.name,
    time_of_day: input.timeOfDay,
    type: input.type,
    xp_value: 10,
    sort_order: sortOrder,
    active_from: today,
    archived_on: null,
  }
}

/** A program that lives only in memory (demo mode, or before migration 004). */
export function localProgram(mode: ProgramMode, today: string): Program {
  return {
    id: `local_${Date.now()}`,
    name: '66-Day Reset',
    start_date: today,
    length_days: RULES.programLength,
    hard_mode: mode === 'hard',
    mode,
    lives: mode === 'last_stand' ? RULES.lastStandLives : null,
    status: 'active',
    ended_on: null,
  }
}
