'use server'

import { createServerSupabaseClient } from '@/lib/supabase'
import { isValidTimeZone, scoreDailyLogUpdate, weekStartISO, writesPillars } from '@/lib/habits'
import { addDays, questXp } from '@/lib/game'
import { DEFAULT_HABIT_SEEDS, legacyLogFields } from '@/lib/quests'
import type { DailyLog, WeeklyLog } from '@/types/habit'
import type { DayCompletions, GameData, Habit, Program, QuestEntry, SummaryMap } from '@/types/game'
import { revalidatePath } from 'next/cache'

async function getUserId(): Promise<string> {
  const supabase = await createServerSupabaseClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) throw new Error('Not authenticated')
  return user.id
}

export async function getDailyLog(date: string): Promise<DailyLog | null> {
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()

  const { data, error } = await supabase
    .from('daily_logs')
    .select('*')
    .eq('user_id', userId)
    .eq('log_date', date)
    .single()

  if (error?.code === 'PGRST116') return null
  if (error) throw error
  return data as DailyLog
}

export async function upsertDailyLog(date: string, fields: Partial<DailyLog>): Promise<DailyLog> {
  assertDate(date)
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()

  // daily_score depends only on the pillar scores. A write without them
  // (a step sync, a reflection) leaves the score as stored; a write with
  // some of them is scored over the stored row. Scoring `fields` alone
  // would reset daily_score to 0.
  let score: { daily_score: number; max_possible_score: number } | null = null
  if (writesPillars(fields)) {
    const { score: s, max } = scoreDailyLogUpdate(await getDailyLog(date), fields)
    score = { daily_score: s, max_possible_score: max }
  }

  const { data, error } = await supabase
    .from('daily_logs')
    .upsert(
      {
        user_id: userId,
        log_date: date,
        ...fields,
        ...score,
      },
      { onConflict: 'user_id,log_date' }
    )
    .select()
    .single()

  if (error) throw error
  revalidatePath('/dashboard')
  return data as DailyLog
}

export async function getWeeklyLog(weekStart: string): Promise<WeeklyLog | null> {
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()

  const { data, error } = await supabase
    .from('weekly_logs')
    .select('*')
    .eq('user_id', userId)
    .eq('week_start_date', weekStart)
    .single()

  if (error?.code === 'PGRST116') return null
  if (error) throw error
  return data as WeeklyLog
}

export async function upsertWeeklyLog(weekStart: string, fields: Partial<WeeklyLog>): Promise<WeeklyLog> {
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()

  const { data, error } = await supabase
    .from('weekly_logs')
    .upsert(
      { user_id: userId, week_start_date: weekStart, ...fields },
      { onConflict: 'user_id,week_start_date' }
    )
    .select()
    .single()

  if (error) throw error
  revalidatePath('/dashboard')
  return data as WeeklyLog
}

/** The 30 days up to and including `today` (the user's local date). */
export async function getLast30Days(today: string): Promise<DailyLog[]> {
  assertDate(today)
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()

  const fromStr = addDays(today, -30)

  const { data, error } = await supabase
    .from('daily_logs')
    .select('*')
    .eq('user_id', userId)
    .gte('log_date', fromStr)
    .lte('log_date', today)
    .order('log_date', { ascending: true })

  if (error) throw error
  return (data ?? []) as DailyLog[]
}

export async function getDateRange(from: string, to: string): Promise<DailyLog[]> {
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()

  const { data, error } = await supabase
    .from('daily_logs')
    .select('*')
    .eq('user_id', userId)
    .gte('log_date', from)
    .lte('log_date', to)
    .order('log_date', { ascending: true })

  if (error) throw error
  return (data ?? []) as DailyLog[]
}

export async function getAllLogs(): Promise<DailyLog[]> {
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()

  const { data, error } = await supabase
    .from('daily_logs')
    .select('*')
    .eq('user_id', userId)
    .order('log_date', { ascending: false })

  if (error) throw error
  return (data ?? []) as DailyLog[]
}

export async function deleteAiInsightCache(date: string): Promise<void> {
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()

  await supabase
    .from('ai_insights')
    .delete()
    .eq('user_id', userId)
    .eq('insight_date', date)
}

export async function getCurrentWeeklyLog(today: string): Promise<WeeklyLog | null> {
  assertDate(today)
  return getWeeklyLog(weekStartISO(today))
}

// ── Profile: time zone ─────────────────────────────────────────────────────────

/** The user's saved IANA time zone, or null if none is saved or migration 005 has not run. */
export async function getProfileTimeZone(): Promise<string | null> {
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()
  const { data, error } = await supabase.from('profiles').select('timezone').eq('user_id', userId).maybeSingle()
  if (error) {
    console.error('Profile time zone unavailable', error.message)
    return null
  }
  const tz = data?.timezone as string | undefined
  return isValidTimeZone(tz) ? tz : null
}

/** Saves the browser's time zone. Returns false if it could not be stored. */
export async function saveProfileTimeZone(timeZone: string): Promise<boolean> {
  if (!isValidTimeZone(timeZone)) throw new Error('Invalid time zone')
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()
  const { error } = await supabase
    .from('profiles')
    .upsert({ user_id: userId, timezone: timeZone, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
  if (error) {
    console.error('Could not save time zone', error.message)
    return false
  }
  revalidatePath('/dashboard')
  return true
}

export async function syncStepsFromGarmin(date: string): Promise<{ steps: number | null }> {
  const { fetchGarminStepsForDate } = await import('@/lib/garmin-connect')
  const steps = await fetchGarminStepsForDate(date)

  await upsertDailyLog(date, {
    habit_step_count: steps,
    habit_step_source: 'garmin',
    ...(steps !== null && steps >= 10000 ? { habit_10k_steps: true } : {}),
  })

  // Keep the quest in step with the synced step count.
  if (steps !== null && steps >= 10000) {
    const supabase = await createServerSupabaseClient()
    const { data: habit } = await supabase
      .from('habits')
      .select('id')
      .eq('legacy_key', 'habit_10k_steps')
      .maybeSingle()
    if (habit) await setQuestCompletion(habit.id as string, date, { done: true, count: null })
  }

  return { steps }
}

// ── Game loop: habits, quest completions, programs ─────────────────────────────

const HABIT_COLUMNS =
  'id, legacy_key, name, icon_key, time_of_day, type, xp_value, sort_order, active_from, archived_on'
const PROGRAM_COLUMNS = 'id, name, start_date, length_days, hard_mode, status, ended_on'
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const PAGE = 1000

export interface HabitInput {
  name: string
  timeOfDay: Habit['time_of_day']
  type: Habit['type']
}

function assertDate(date: string): void {
  if (!ISO_DATE.test(date)) throw new Error('Invalid date')
}

function cleanHabitInput(input: HabitInput): { name: string; time_of_day: string; type: string } {
  const name = input.name.trim().slice(0, 60)
  if (!name) throw new Error('Habit name is required')
  if (!['morning', 'afternoon', 'evening'].includes(input.timeOfDay)) throw new Error('Invalid time of day')
  if (!['yes-no', 'count'].includes(input.type)) throw new Error('Invalid habit type')
  return { name, time_of_day: input.timeOfDay, type: input.type }
}

/** Loads everything the game loop needs. Seeds the built-in habits on first use. */
export async function getGameData(selectedDate: string, today: string): Promise<GameData> {
  assertDate(selectedDate)
  assertDate(today)
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()

  let { data: habits, error } = await supabase
    .from('habits')
    .select(HABIT_COLUMNS)
    .eq('user_id', userId)
    .order('sort_order', { ascending: true })
  if (error) throw error

  if (!habits || habits.length === 0) {
    const seeded = await supabase
      .from('habits')
      .upsert(
        DEFAULT_HABIT_SEEDS.map((seed) => ({ ...seed, user_id: userId, active_from: today })),
        { onConflict: 'user_id,legacy_key', ignoreDuplicates: true }
      )
      .select(HABIT_COLUMNS)
    if (seeded.error) throw seeded.error
    habits = seeded.data
  }

  const [programs, completions, summaries] = await Promise.all([
    supabase.from('programs').select(PROGRAM_COLUMNS).eq('user_id', userId),
    supabase
      .from('habit_completions')
      .select('habit_id, done, count')
      .eq('user_id', userId)
      .eq('log_date', selectedDate),
    loadSummaries(userId),
  ])
  if (programs.error) throw programs.error
  if (completions.error) throw completions.error

  const dayCompletions: DayCompletions = {}
  for (const row of completions.data ?? []) {
    dayCompletions[row.habit_id as string] = { done: !!row.done, count: row.count as number | null }
  }

  return {
    habits: (habits ?? []) as Habit[],
    programs: (programs.data ?? []) as Program[],
    summaries,
    dayCompletions,
  }
}

/** Reads the per-day quest summary view, paging past PostgREST's row cap. */
async function loadSummaries(userId: string): Promise<SummaryMap> {
  const supabase = await createServerSupabaseClient()
  const summaries: SummaryMap = {}
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('daily_quest_summary')
      .select('log_date, done_count, base_xp')
      .eq('user_id', userId)
      .order('log_date', { ascending: true })
      .range(from, from + PAGE - 1)
    if (error) throw error
    for (const row of data ?? []) {
      summaries[row.log_date as string] = { done: row.done_count as number, baseXp: row.base_xp as number }
    }
    if (!data || data.length < PAGE) return summaries
  }
}

/** Ticks or unticks a quest. Built-in habits are mirrored into daily_logs. */
export async function setQuestCompletion(habitId: string, date: string, entry: QuestEntry): Promise<void> {
  assertDate(date)
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()

  const { data: habit, error: habitError } = await supabase
    .from('habits')
    .select('id, legacy_key, type, xp_value')
    .eq('id', habitId)
    .eq('user_id', userId)
    .single()
  if (habitError) throw habitError

  const count = entry.done && habit.type === 'count' ? entry.count : null
  const { error } = await supabase.from('habit_completions').upsert(
    {
      user_id: userId,
      habit_id: habitId,
      log_date: date,
      done: entry.done,
      count,
      xp_awarded: entry.done ? questXp(habit as Pick<Habit, 'xp_value' | 'type'>, count) : 0,
    },
    { onConflict: 'habit_id,log_date' }
  )
  if (error) throw error

  if (habit.legacy_key) {
    // Only the habit's own columns are sent, so scores and notes are untouched.
    const { error: logError } = await supabase.from('daily_logs').upsert(
      {
        user_id: userId,
        log_date: date,
        ...legacyLogFields(habit.legacy_key as string, { done: entry.done, count }),
      },
      { onConflict: 'user_id,log_date' }
    )
    if (logError) throw logError
  }
}

export async function createHabit(input: HabitInput, today: string): Promise<Habit> {
  assertDate(today)
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()

  const { count } = await supabase
    .from('habits')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)

  const { data, error } = await supabase
    .from('habits')
    .insert({ ...cleanHabitInput(input), user_id: userId, active_from: today, sort_order: 100 + (count ?? 0) })
    .select(HABIT_COLUMNS)
    .single()
  if (error) throw error
  return data as Habit
}

export async function updateHabit(habitId: string, input: HabitInput): Promise<Habit> {
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()

  const { data, error } = await supabase
    .from('habits')
    .update({ ...cleanHabitInput(input), updated_at: new Date().toISOString() })
    .eq('id', habitId)
    .eq('user_id', userId)
    .select(HABIT_COLUMNS)
    .single()
  if (error) throw error
  return data as Habit
}

/** Retires a habit from `today` on. Its history, XP and streak days are kept. */
export async function archiveHabit(habitId: string, today: string): Promise<void> {
  assertDate(today)
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()

  const { error } = await supabase
    .from('habits')
    .update({ archived_on: today, updated_at: new Date().toISOString() })
    .eq('id', habitId)
    .eq('user_id', userId)
  if (error) throw error
}

export interface LocalHabitImport {
  habit: HabitInput
  createdOn: string
  /** log_date → entry, from the old localStorage logs. */
  log: Record<string, QuestEntry>
}

/** One-off move of the old localStorage custom habits into the database. */
export async function importLocalHabits(items: LocalHabitImport[], today: string): Promise<Habit[]> {
  assertDate(today)
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()
  const created: Habit[] = []

  for (const [i, item] of items.slice(0, 50).entries()) {
    const dates = Object.keys(item.log).filter((d) => ISO_DATE.test(d) && d <= today)
    const first = [ISO_DATE.test(item.createdOn) ? item.createdOn : today, ...dates].sort()[0]
    const { data: habit, error } = await supabase
      .from('habits')
      .insert({ ...cleanHabitInput(item.habit), user_id: userId, active_from: first, sort_order: 100 + i })
      .select(HABIT_COLUMNS)
      .single()
    if (error) throw error
    created.push(habit as Habit)

    const rows = dates
      .filter((d) => item.log[d]?.done)
      .map((d) => {
        const count = habit.type === 'count' ? item.log[d].count : null
        return {
          user_id: userId,
          habit_id: habit.id as string,
          log_date: d,
          done: true,
          count,
          xp_awarded: questXp(habit as Pick<Habit, 'xp_value' | 'type'>, count),
        }
      })
    if (rows.length > 0) {
      const { error: rowsError } = await supabase
        .from('habit_completions')
        .upsert(rows, { onConflict: 'habit_id,log_date' })
      if (rowsError) throw rowsError
    }
  }
  return created
}

/** Starts a new program today. Any run still marked active is closed first. */
export async function startProgram(
  hardMode: boolean,
  today: string,
  finished?: { id: string; completedOn: string }
): Promise<Program> {
  assertDate(today)
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()

  if (finished) {
    assertDate(finished.completedOn)
    await supabase
      .from('programs')
      .update({ status: 'completed', ended_on: finished.completedOn, updated_at: new Date().toISOString() })
      .eq('id', finished.id)
      .eq('user_id', userId)
  }
  const { error: closeError } = await supabase
    .from('programs')
    .update({ status: 'abandoned', ended_on: addDays(today, -1), updated_at: new Date().toISOString() })
    .eq('user_id', userId)
    .eq('status', 'active')
  if (closeError) throw closeError

  const { data, error } = await supabase
    .from('programs')
    .insert({ user_id: userId, start_date: today, hard_mode: hardMode })
    .select(PROGRAM_COLUMNS)
    .single()
  if (error) throw error
  return data as Program
}

/** Ends the active program. From today on, normal rules apply again. */
export async function abandonProgram(programId: string, today: string): Promise<void> {
  assertDate(today)
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()

  const { error } = await supabase
    .from('programs')
    .update({ status: 'abandoned', ended_on: addDays(today, -1), updated_at: new Date().toISOString() })
    .eq('id', programId)
    .eq('user_id', userId)
  if (error) throw error
}
