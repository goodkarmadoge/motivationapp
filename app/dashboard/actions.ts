'use server'

import { createServerSupabaseClient } from '@/lib/supabase'
import { isValidTimeZone, scoreDailyLogUpdate, weekStartISO, writesPillars } from '@/lib/habits'
import { RULES, addDays, computeGameState, dayTarget, questXp, requiredHabitsOn } from '@/lib/game'
import { DEFAULT_HABIT_SEEDS, DEVOTION_SEED, legacyLogFields } from '@/lib/quests'
import {
  CHARACTER,
  DOMAINS,
  bonusXp,
  computeBond,
  homeGroundsForLevel,
  normalizeTag,
  questBonus,
  slotsForLevel,
} from '@/lib/character'
import {
  COMPANION,
  HARD_DAY_MAX_SCORE,
  NO_GIFT,
  cleanCompanionName,
  heartBand,
  rollGift,
  type HeartActs,
} from '@/lib/companion'
import {
  TRAILCRAFT,
  canRespec,
  freeRerollsLeft,
  perkEffects,
  rollBonusXp,
  rollModifiers,
  rollOutcome,
  sparksHeld,
  validPerks,
} from '@/lib/trailcraft'
import { seasonAnchor, seasonFor } from '@/lib/character'
import { DEEDS_RULES, trialFor, trophyKey, trophyXpByDay } from '@/lib/deeds'
import type { DailyLog, WeeklyLog } from '@/types/habit'
import type {
  CharacterHistory,
  CompanionData,
  DayCompletions,
  Domain,
  GameData,
  Habit,
  HistoryRow,
  HudMode,
  ProfileSettings,
  Program,
  ProgramMode,
  QuestEntry,
  SummaryMap,
  TextScale,
  TrailData,
  TrailDay,
  FeatsData,
} from '@/types/game'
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
  'id, legacy_key, name, icon_key, time_of_day, type, xp_value, sort_order, active_from, archived_on, domain, tags, optional'
const PROFILE_COLUMNS = 'sworn_foes, home_grounds, hud_mode, text_scale, perks, perks_respec_on'
/** Before migration 009: no perks. */
const PROFILE_COLUMNS_V1 = 'sworn_foes, home_grounds, hud_mode, text_scale'
const PROGRAM_COLUMNS = 'id, name, start_date, length_days, hard_mode, mode, lives, status, ended_on'
/** Columns before migration 008; mode is then read from hard_mode. */
const PROGRAM_COLUMNS_V1 = 'id, name, start_date, length_days, hard_mode, status, ended_on'
const PROGRAM_MODES: readonly ProgramMode[] = ['normal', 'hard', 'last_stand']

/** The user's programs; falls back to the pre-008 columns if `mode` is missing. */
async function loadPrograms(
  supabase: Awaited<ReturnType<typeof createServerSupabaseClient>>,
  userId: string
): Promise<Program[]> {
  const res = await supabase.from('programs').select(PROGRAM_COLUMNS).eq('user_id', userId)
  if (!res.error) return (res.data ?? []) as Program[]
  if (res.error.code !== '42703') throw res.error
  const old = await supabase.from('programs').select(PROGRAM_COLUMNS_V1).eq('user_id', userId)
  if (old.error) throw old.error
  return (old.data ?? []) as Program[]
}
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/
const PAGE = 1000

export interface HabitInput {
  name: string
  timeOfDay: Habit['time_of_day']
  type: Habit['type']
  domain?: Domain | null
  tags?: string[]
}

function assertDate(date: string): void {
  if (!ISO_DATE.test(date)) throw new Error('Invalid date')
}

function cleanHabitInput(input: HabitInput): Record<string, unknown> {
  const name = input.name.trim().slice(0, 60)
  if (!name) throw new Error('Habit name is required')
  if (!['morning', 'afternoon', 'evening'].includes(input.timeOfDay)) throw new Error('Invalid time of day')
  if (!['yes-no', 'count'].includes(input.type)) throw new Error('Invalid habit type')
  const out: Record<string, unknown> = { name, time_of_day: input.timeOfDay, type: input.type }
  if (input.domain !== undefined) {
    if (input.domain !== null && !(input.domain in DOMAINS)) throw new Error('Invalid domain')
    out.domain = input.domain
  }
  if (input.tags !== undefined) out.tags = cleanTags(input.tags, 8)
  return out
}

function cleanTags(tags: string[], max: number): string[] {
  return [...new Set(tags.map(normalizeTag).filter(Boolean))].slice(0, max)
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

  if (!(habits ?? []).some((h) => h.domain === 'devotion')) {
    const devotion = await supabase
      .from('habits')
      .insert({ ...DEVOTION_SEED, user_id: userId, active_from: today })
      .select(HABIT_COLUMNS)
      .single()
    if (devotion.error) throw devotion.error
    habits = [...(habits ?? []), devotion.data]
  }

  const [programs, completions, summaries, profile, history, companion, trail, feats] = await Promise.all([
    loadPrograms(supabase, userId),
    supabase
      .from('habit_completions')
      .select('habit_id, done, count')
      .eq('user_id', userId)
      .eq('log_date', selectedDate),
    loadSummaries(userId),
    loadProfile(userId),
    loadHistory(userId, today),
    loadCompanion(userId).catch(() => null),
    loadTrail(userId).catch(() => null),
    loadFeats(userId).catch(() => null),
  ])
  if (completions.error) throw completions.error

  const dayCompletions: DayCompletions = {}
  for (const row of completions.data ?? []) {
    dayCompletions[row.habit_id as string] = { done: !!row.done, count: row.count as number | null }
  }

  return {
    habits: (habits ?? []) as Habit[],
    programs,
    summaries,
    dayCompletions,
    profile,
    history,
    companion,
    trail,
    feats,
  }
}

const DEFAULT_PROFILE: ProfileSettings = { swornFoes: [], homeGrounds: ['hearth'], hudMode: 'full', textScale: 100, perks: [], perksRespecOn: null }

function toProfile(row: Record<string, unknown> | null): ProfileSettings {
  if (!row) return DEFAULT_PROFILE
  return {
    swornFoes: (row.sworn_foes as string[]) ?? [],
    homeGrounds: ((row.home_grounds as Domain[]) ?? ['hearth']).filter((d) => d in DOMAINS),
    hudMode: (row.hud_mode as HudMode) ?? 'full',
    textScale: (row.text_scale as TextScale) ?? 100,
    perks: (row.perks as string[] | undefined) ?? [],
    perksRespecOn: (row.perks_respec_on as string | null | undefined) ?? null,
  }
}

async function loadProfile(userId: string): Promise<ProfileSettings> {
  const supabase = await createServerSupabaseClient()
  const res = await supabase.from('profiles').select(PROFILE_COLUMNS).eq('user_id', userId).maybeSingle()
  if (!res.error) return toProfile(res.data)
  if (res.error.code !== '42703') throw res.error
  const old = await supabase.from('profiles').select(PROFILE_COLUMNS_V1).eq('user_id', userId).maybeSingle()
  if (old.error) throw old.error
  return toProfile(old.data)
}

/** Every done quest (for mastery) plus the weekly recaps and reflections attributes read. */
async function loadHistory(userId: string, today: string): Promise<CharacterHistory> {
  const supabase = await createServerSupabaseClient()
  const windowStart = addDays(today, -(CHARACTER.windowDays + 6))
  const completions: HistoryRow[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('habit_completions')
      .select('habit_id, log_date, count')
      .eq('user_id', userId)
      .eq('done', true)
      .order('log_date', { ascending: true })
      .range(from, from + PAGE - 1)
    if (error) throw error
    for (const r of data ?? []) {
      completions.push({ habitId: r.habit_id as string, date: r.log_date as string, count: r.count as number | null })
    }
    if (!data || data.length < PAGE) break
  }
  const [weekly, reflections] = await Promise.all([
    supabase
      .from('weekly_logs')
      .select('week_start:week_start_date, had_social_event, did_pickleball_cardio, planned_hosted_event, gym_4_plus_times')
      .eq('user_id', userId)
      .gte('week_start_date', windowStart),
    supabase
      .from('daily_logs')
      .select('log_date')
      .eq('user_id', userId)
      .gte('log_date', windowStart)
      .not('evening_reflection', 'is', null)
      .neq('evening_reflection', ''),
  ])
  if (weekly.error) throw weekly.error
  if (reflections.error) throw reflections.error
  return {
    completions,
    weekly: (weekly.data ?? []) as CharacterHistory['weekly'],
    reflectionDays: (reflections.data ?? []).map((r) => r.log_date as string),
  }
}

/** Lifetime weighted completions of one habit, not counting `exceptDate`. */
async function habitLifetimeTotal(habitId: string, type: string, exceptDate: string): Promise<number> {
  const supabase = await createServerSupabaseClient()
  let total = 0
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('habit_completions')
      .select('count')
      .eq('habit_id', habitId)
      .eq('done', true)
      .neq('log_date', exceptDate)
      .range(from, from + PAGE - 1)
    if (error) throw error
    for (const r of data ?? []) total += type === 'count' ? Math.max((r.count as number | null) ?? 1, 1) : 1
    if (!data || data.length < PAGE) return total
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
    .select('id, legacy_key, type, xp_value, domain, tags')
    .eq('id', habitId)
    .eq('user_id', userId)
    .single()
  if (habitError) throw habitError

  const count = entry.done && habit.type === 'count' ? entry.count : null
  // The character bonus is fixed now, at completion time.
  const xp = entry.done ? await awardFor(userId, habit as AwardHabit, date, count) : 0
  const { error } = await supabase.from('habit_completions').upsert(
    {
      user_id: userId,
      habit_id: habitId,
      log_date: date,
      done: entry.done,
      count,
      xp_awarded: xp,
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

type AwardHabit = Pick<Habit, 'id' | 'type' | 'xp_value' | 'tags' | 'domain'>

/** XP a done quest earns on `date`: its own XP, character bonus and the day's roll. */
async function awardFor(userId: string, habit: AwardHabit, date: string, count: number | null): Promise<number> {
  const [profile, lifetime, roll] = await Promise.all([
    loadProfile(userId),
    habitLifetimeTotal(habit.id, habit.type, date),
    rollBonusFor(userId, habit, date),
  ])
  return questXp(habit, count, bonusXp(questBonus(habit, profile, lifetime)) + roll)
}

/** After a roll or re-roll, quests already done today are paid again at the new roll. */
async function rescoreDay(userId: string, date: string): Promise<void> {
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase
    .from('habit_completions')
    .select('habit_id, count, habits!inner(id, type, xp_value, tags, domain)')
    .eq('user_id', userId)
    .eq('log_date', date)
    .eq('done', true)
  if (error) throw error
  // In parallel: a full day re-paid one quest at a time kept the roll waiting.
  await Promise.all(
    (data ?? []).map(async (row) => {
      const habit = (Array.isArray(row.habits) ? row.habits[0] : row.habits) as AwardHabit
      const xp = await awardFor(userId, habit, date, (row.count as number | null) ?? null)
      const res = await supabase
        .from('habit_completions')
        .update({ xp_awarded: xp })
        .eq('user_id', userId)
        .eq('habit_id', row.habit_id as string)
        .eq('log_date', date)
      if (res.error) throw res.error
    })
  )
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
  mode: ProgramMode,
  today: string,
  finished?: { id: string; completedOn: string }
): Promise<Program> {
  assertDate(today)
  if (!PROGRAM_MODES.includes(mode)) throw new Error('Unknown program mode')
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
    .insert({
      user_id: userId,
      start_date: today,
      hard_mode: mode === 'hard',
      mode,
      lives: mode === 'last_stand' ? RULES.lastStandLives : null,
    })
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

// ── Character ─────────────────────────────────────────────────────

async function saveProfile(fields: Record<string, unknown>): Promise<void> {
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()
  const { error } = await supabase
    .from('profiles')
    .upsert({ user_id: userId, ...fields, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
  if (error) throw error
}

/** Current level, derived the same way the dashboard derives it. */
async function currentLevel(today: string): Promise<number> {
  return (await levelAndSeason(today)).level
}

/** Level (with perk tuning) and the current season, derived as the dashboard does. */
async function levelAndSeason(today: string): Promise<{ level: number; seasonStart: string; profile: ProfileSettings }> {
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()
  const [habits, programs, summaries, profile, feats] = await Promise.all([
    supabase.from('habits').select(HABIT_COLUMNS).eq('user_id', userId),
    loadPrograms(supabase, userId),
    loadSummaries(userId),
    loadProfile(userId),
    loadFeats(userId).catch(() => null),
  ])
  if (habits.error) throw habits.error
  const effects = perkEffects(profile.perks)
  const level = computeGameState({
    habits: (habits.data ?? []) as Habit[],
    programs,
    summaries,
    today,
    tuning: { maxFreezes: effects.maxFreezes, recoverDays: effects.recoverDays },
    extraXp: trophyXpByDay(feats?.trophies ?? []),
  }).level
  const season = seasonFor(seasonAnchor(programs, Object.keys(summaries), today), today)
  return { level, seasonStart: season.start, profile }
}

/** Names the Sworn Foes. Slots open at levels 1, 6 and 10. */
export async function saveSwornFoes(foes: string[], today: string): Promise<string[]> {
  assertDate(today)
  const slots = slotsForLevel(await currentLevel(today))
  const clean = cleanTags(foes, slots)
  await saveProfile({ sworn_foes: clean })
  return clean
}

/** Brings the stored Home Grounds up to the ones the current level has earned. */
export async function syncHomeGrounds(today: string): Promise<Domain[]> {
  assertDate(today)
  const grounds = homeGroundsForLevel(await currentLevel(today))
  await saveProfile({ home_grounds: grounds })
  return grounds
}

export async function saveDisplaySettings(hudMode: HudMode, textScale: TextScale): Promise<void> {
  if (!['full', 'minimal', 'off'].includes(hudMode)) throw new Error('Invalid HUD mode')
  if (![100, 115, 130].includes(textScale)) throw new Error('Invalid text size')
  await saveProfile({ hud_mode: hudMode, text_scale: textScale })
}

/** Sets the tags on a quest (a tag matching a Sworn Foe earns the foe bonus). */
export async function setHabitTags(habitId: string, tags: string[]): Promise<string[]> {
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()
  const clean = cleanTags(tags, 8)
  const { error } = await supabase
    .from('habits')
    .update({ tags: clean, updated_at: new Date().toISOString() })
    .eq('id', habitId)
    .eq('user_id', userId)
  if (error) throw error
  return clean
}

// ── Companion ─────────────────────────────────────────────────────

/** Counts the acts that raise Heart. Each is a lifetime count. */
async function loadHeartActs(userId: string): Promise<HeartActs> {
  const supabase = await createServerSupabaseClient()
  const head = { count: 'exact' as const, head: true }
  const [reflections, weeklyNotes, hardDays, unticks] = await Promise.all([
    supabase
      .from('daily_logs')
      .select('log_date', head)
      .eq('user_id', userId)
      .not('evening_reflection', 'is', null)
      .neq('evening_reflection', ''),
    supabase
      .from('weekly_logs')
      .select('id', head)
      .eq('user_id', userId)
      .not('weekly_recap_note', 'is', null)
      .neq('weekly_recap_note', ''),
    supabase
      .from('daily_logs')
      .select('log_date', head)
      .eq('user_id', userId)
      .gt('daily_score', 0)
      .lte('daily_score', HARD_DAY_MAX_SCORE),
    supabase.from('habit_completions').select('id', head).eq('user_id', userId).eq('done', false),
  ])
  for (const r of [reflections, weeklyNotes, hardDays, unticks]) if (r.error) throw r.error
  return {
    reflections: reflections.count ?? 0,
    weeklyNotes: weeklyNotes.count ?? 0,
    hardDaysLogged: hardDays.count ?? 0,
    unticks: unticks.count ?? 0,
  }
}

/**
 * The companion as the client may see it. Heart leaves as a band only.
 * Before migration 007 the name and trinkets fall back to defaults.
 */
async function loadCompanion(userId: string): Promise<CompanionData> {
  const supabase = await createServerSupabaseClient()
  const [acts, profile, trinkets] = await Promise.all([
    loadHeartActs(userId),
    supabase.from('profiles').select('companion_name').eq('user_id', userId).maybeSingle(),
    supabase
      .from('unlocks')
      .select('key, unlocked_at')
      .eq('user_id', userId)
      .eq('kind', 'trinket')
      .order('unlocked_at', { ascending: true }),
  ])
  const enabled = !profile.error && !trinkets.error
  return {
    name: (profile.data?.companion_name as string | undefined) ?? COMPANION.defaultName,
    heartBand: heartBand(acts),
    trinkets: (trinkets.data ?? []).map((t) => ({ key: t.key as string, foundAt: t.unlocked_at as string })),
    enabled,
  }
}

/** Whether `date` met the normal bar (half the day's required quests). */
async function dayCounted(userId: string, habits: Habit[], date: string): Promise<boolean> {
  const supabase = await createServerSupabaseClient()
  const total = requiredHabitsOn(habits, date).length
  if (total === 0) return false
  const { data, error } = await supabase
    .from('daily_quest_summary')
    .select('done_count')
    .eq('user_id', userId)
    .eq('log_date', date)
    .maybeSingle()
  if (error) throw error
  return ((data?.done_count as number | undefined) ?? 0) >= dayTarget(total, false)
}

function randomUnit(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32
}

/**
 * First open of a local day: rolls whether Karma brought a gift. The roll
 * is stored once and never repeated. Returns today's trinket key, or null.
 */
export async function openCompanionDay(today: string): Promise<string | null> {
  assertDate(today)
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()

  const existing = await supabase
    .from('daily_state')
    .select('gift_key')
    .eq('user_id', userId)
    .eq('log_date', today)
    .maybeSingle()
  if (existing.error) throw existing.error
  if (existing.data?.gift_key) return existing.data.gift_key === NO_GIFT ? null : (existing.data.gift_key as string)

  const [habitRows, history, owned] = await Promise.all([
    supabase.from('habits').select(HABIT_COLUMNS).eq('user_id', userId),
    loadHistory(userId, today),
    supabase.from('unlocks').select('key').eq('user_id', userId).eq('kind', 'trinket'),
  ])
  if (habitRows.error) throw habitRows.error
  if (owned.error) throw owned.error
  const habits = (habitRows.data ?? []) as Habit[]
  const bond = computeBond({ habits, ...history, today })
  const profile = await loadProfile(userId)
  const gift = rollGift({
    chanceMultiplier: perkEffects(profile.perks).giftChanceMultiplier,
    bond,
    restedLastNight: await dayCounted(userId, habits, addDays(today, -1)),
    owned: (owned.data ?? []).map((r) => r.key as string),
    rand: [randomUnit(), randomUnit()],
  })

  // Only the first writer of the day's roll wins; a second tab reads its result.
  const insert = await supabase
    .from('daily_state')
    .upsert({ user_id: userId, log_date: today }, { onConflict: 'user_id,log_date', ignoreDuplicates: true })
  if (insert.error) throw insert.error
  const won = await supabase
    .from('daily_state')
    .update({ gift_key: gift })
    .eq('user_id', userId)
    .eq('log_date', today)
    .is('gift_key', null)
    .select('gift_key')
  if (won.error) throw won.error
  if (won.data.length === 0) return openCompanionDay(today)

  if (gift === NO_GIFT) return null
  const unlock = await supabase
    .from('unlocks')
    .upsert({ user_id: userId, key: gift, kind: 'trinket' }, { onConflict: 'user_id,key', ignoreDuplicates: true })
  if (unlock.error) throw unlock.error
  return gift
}

/** The client's Heart band after a Heart act (never the count behind it). */
export async function getHeartBand(): Promise<CompanionData['heartBand']> {
  return heartBand(await loadHeartActs(await getUserId()))
}

export async function saveCompanionName(name: string): Promise<string> {
  const clean = cleanCompanionName(name)
  await saveProfile({ companion_name: clean })
  return clean
}

// ── Trailcraft: daily roll, Sparks, perks ─────────────────────────

const TRAIL_COLUMNS = 'log_date, roll, roll_mod, rerolls, sparks_spent, free_reroll'

/** Every stored day state (one row per day); null-safe before migration 009. */
async function loadTrail(userId: string): Promise<TrailData> {
  const supabase = await createServerSupabaseClient()
  const days: Record<string, TrailDay> = {}
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('daily_state')
      .select(TRAIL_COLUMNS)
      .eq('user_id', userId)
      .order('log_date', { ascending: true })
      .range(from, from + PAGE - 1)
    if (error) {
      if (error.code === '42703') return { enabled: false, days: {} }
      throw error
    }
    for (const r of data ?? []) days[r.log_date as string] = toTrailDay(r)
    if (!data || data.length < PAGE) break
  }
  return { enabled: true, days }
}

function toTrailDay(r: Record<string, unknown>): TrailDay {
  return {
    roll: (r.roll as number | null) ?? null,
    modifier: (r.roll_mod as number | null) ?? 0,
    rerolls: (r.rerolls as number | null) ?? 0,
    sparksSpent: (r.sparks_spent as number | null) ?? 0,
    freeReroll: !!r.free_reroll,
  }
}

async function activeHabits(userId: string): Promise<Habit[]> {
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase.from('habits').select(HABIT_COLUMNS).eq('user_id', userId)
  if (error) throw error
  return (data ?? []) as Habit[]
}

/** Roll bonus for a quest ticked on `date`; zero if that day has no roll or 009 is missing. */
async function rollBonusFor(userId: string, habit: Pick<Habit, 'id' | 'xp_value'>, date: string): Promise<number> {
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase
    .from('daily_state')
    .select('roll, roll_mod, rerolls')
    .eq('user_id', userId)
    .eq('log_date', date)
    .maybeSingle()
  if (error || !data?.roll) return 0
  const outcome = rollOutcome({
    natural: data.roll as number,
    modifier: (data.roll_mod as number) ?? 0,
    rerolls: (data.rerolls as number) ?? 0,
    habits: await activeHabits(userId),
    date,
  })
  return rollBonusXp(outcome, habit)
}

function d20(): number {
  return 1 + Math.floor(randomUnit() * TRAILCRAFT.die)
}

/** First roll of the local day. Stored once; a second call returns the stored roll. */
export async function rollToday(today: string): Promise<TrailDay> {
  assertDate(today)
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()

  const existing = await supabase.from('daily_state').select(TRAIL_COLUMNS).eq('user_id', userId).eq('log_date', today).maybeSingle()
  if (existing.error) throw existing.error
  if (existing.data?.roll) return toTrailDay(existing.data)

  const yesterday = addDays(today, -1)
  const [habits, profile, yDone] = await Promise.all([
    activeHabits(userId),
    loadProfile(userId),
    supabase.from('habit_completions').select('habit_id').eq('user_id', userId).eq('log_date', yesterday).eq('done', true),
  ])
  if (yDone.error) throw yDone.error
  const mods = rollModifiers({
    habits,
    homeGrounds: profile.homeGrounds,
    yesterdayDone: new Set((yDone.data ?? []).map((r) => r.habit_id as string)),
    yesterdayCounted: await dayCounted(userId, habits, yesterday),
    today,
  })
  const natural = d20()

  const insert = await supabase
    .from('daily_state')
    .upsert({ user_id: userId, log_date: today }, { onConflict: 'user_id,log_date', ignoreDuplicates: true })
  if (insert.error) throw insert.error
  const won = await supabase
    .from('daily_state')
    .update({ roll: natural, roll_mod: mods.reduce((s, m) => s + m.value, 0) })
    .eq('user_id', userId)
    .eq('log_date', today)
    .is('roll', null)
    .select(TRAIL_COLUMNS)
  if (won.error) throw won.error
  if (won.data.length === 0) return rollToday(today)

  await rescoreDay(userId, today)
  if (natural === 1) {
    // "Karma ate the map." The deed is kept the first time.
    await supabase
      .from('unlocks')
      .upsert({ user_id: userId, key: 'deed:ate-the-map', kind: 'deed', meta: { on_day: today } }, { onConflict: 'user_id,key', ignoreDuplicates: true })
  }
  return toTrailDay(won.data[0])
}

/** Re-rolls today's die: free once a week with Steady Hand, otherwise for one Spark. */
export async function rerollToday(today: string, free: boolean): Promise<TrailDay> {
  assertDate(today)
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()

  const [trail, profile] = await Promise.all([loadTrail(userId), loadProfile(userId)])
  const day = trail.days[today]
  if (!day?.roll) throw new Error('Roll first')

  const update: Record<string, unknown> = { roll: d20(), rerolls: day.rerolls + 1 }
  if (free) {
    const usedOn = Object.entries(trail.days).filter(([, d]) => d.freeReroll).map(([date]) => date)
    if (freeRerollsLeft(profile.perks, usedOn, today) < 1) throw new Error('No free re-roll left this week')
    update.free_reroll = true
  } else {
    const [habits, history] = await Promise.all([activeHabits(userId), loadHistory(userId, today)])
    const spent = Object.fromEntries(Object.entries(trail.days).map(([date, d]) => [date, d.sparksSpent]))
    const held = sparksHeld({
      habits,
      completions: history.completions,
      swornFoes: profile.swornFoes,
      homeGrounds: profile.homeGrounds,
      spent,
      today,
    })
    if (held < TRAILCRAFT.rerollCost) throw new Error('No Sparks to spend')
    update.sparks_spent = day.sparksSpent + TRAILCRAFT.rerollCost
  }

  // Only applies if nobody re-rolled in between.
  const { data, error } = await supabase
    .from('daily_state')
    .update(update)
    .eq('user_id', userId)
    .eq('log_date', today)
    .eq('rerolls', day.rerolls)
    .select(TRAIL_COLUMNS)
  if (error) throw error
  if (data.length === 0) throw new Error('Already re-rolled. Refresh.')
  await rescoreDay(userId, today)
  return toTrailDay(data[0])
}

/** Learns perks. Points come from level; unlearning needs a respec. */
export async function savePerks(perks: string[], today: string): Promise<string[]> {
  assertDate(today)
  const { level, profile } = await levelAndSeason(today)
  const clean = validPerks(perks, level)
  if (!clean) throw new Error('Not enough points')
  if (profile.perks.some((p) => !clean.includes(p as (typeof clean)[number]))) throw new Error('Respec to unlearn a perk')
  await saveProfile({ perks: clean })
  return clean
}

/** Forgets every perk, once per season. */
export async function respecPerks(today: string): Promise<void> {
  assertDate(today)
  const { seasonStart, profile } = await levelAndSeason(today)
  if (!canRespec(profile.perksRespecOn, seasonStart)) throw new Error('One respec per season')
  await saveProfile({ perks: [], perks_respec_on: today })
}

// ── Feats: Trophies and one-off deeds ─────────────────────────────

async function loadFeats(userId: string): Promise<FeatsData> {
  const supabase = await createServerSupabaseClient()
  const { data, error } = await supabase
    .from('unlocks')
    .select('key, kind, unlocked_at, meta')
    .eq('user_id', userId)
    .in('kind', ['trophy', 'deed'])
    .order('unlocked_at', { ascending: true })
  if (error) throw error
  const feats: FeatsData = { trophies: [], deeds: {} }
  for (const r of data ?? []) {
    const meta = (r.meta ?? {}) as { trial?: string; on?: string; xp?: number; on_day?: string }
    if (r.kind === 'trophy') {
      feats.trophies.push({
        weekStart: (r.key as string).replace('trophy:', ''),
        trial: meta.trial ?? '',
        on: meta.on ?? (r.unlocked_at as string).slice(0, 10),
        xp: meta.xp ?? DEEDS_RULES.trophyXp,
      })
    } else {
      // Older deeds have no local day stored; the UTC day is close enough to show.
      feats.deeds[r.key as string] = meta.on_day ?? (r.unlocked_at as string).slice(0, 10)
    }
  }
  return feats
}

/** Claims this week's Trophy once its Weekly Trial is complete. Stored once per week. */
export async function claimTrophy(today: string): Promise<FeatsData['trophies'][number]> {
  assertDate(today)
  const supabase = await createServerSupabaseClient()
  const userId = await getUserId()
  const [habits, history, summaries] = await Promise.all([
    activeHabits(userId),
    loadHistory(userId, today),
    loadSummaries(userId),
  ])
  const trial = trialFor({ habits, completions: history.completions, summaries, today })
  if (!trial?.done) throw new Error('The trial is not finished yet')
  const trophy = { weekStart: trial.weekStart, trial: trial.key, on: today, xp: DEEDS_RULES.trophyXp }
  const { error } = await supabase.from('unlocks').upsert(
    { user_id: userId, key: trophyKey(trial.weekStart), kind: 'trophy', meta: { trial: trial.key, on: today, xp: trophy.xp } },
    { onConflict: 'user_id,key', ignoreDuplicates: true }
  )
  if (error) throw error
  const feats = await loadFeats(userId)
  return feats.trophies.find((t) => t.weekStart === trial.weekStart) ?? trophy
}
