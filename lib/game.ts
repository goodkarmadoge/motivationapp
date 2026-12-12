// Game rules: XP, levels, streaks, streak freezes, the 66-day program
// and its modes (Normal, Hard Mode with drop and recover, Last Stand). Everything here is a pure function of the stored data
// (habits, per-day summaries, programs), so the game state can never
// drift from the completion history. No imports besides types — keep
// it that way so it runs in tests, on the server and in the browser.

import type {
  DaySummary,
  GameState,
  Habit,
  DayMark,
  PendingDrop,
  Program,
  ProgramMode,
  ProgramProgress,
  SummaryMap,
} from '../types/game'

export const RULES = {
  /** Extra XP for each count above 1 on a count habit. */
  countStepXp: 5,
  /** Bonus for finishing every quest in a day. */
  perfectDayXp: 25,
  /** Streak bonus per counted day: this × streak length, capped. */
  streakXpPerDay: 2,
  streakXpCapDays: 10,
  /** One-off bonuses when the streak reaches these lengths. */
  milestones: { 7: 50, 21: 150, 30: 250, 66: 500 } as Record<number, number>,
  /** A freeze is earned every N streak days, up to maxFreezes held. */
  freezeEvery: 7,
  maxFreezes: 2,
  /** Normal mode: share of the day's quests needed for the day to count. */
  normalBar: 0.5,
  /** Hard Mode: XP dropped on a missed day (never below zero). */
  hardDropXp: 50,
  /** Hard Mode: days after a miss on which hitting the bar wins the drop back. */
  recoverDays: 1,
  /** Last Stand: lives a run starts with. */
  lastStandLives: 6,
  /** Bonus for finishing a program, scaled by days hit. */
  programCompleteXp: 500,
  programLength: 66,
} as const

// ── Dates (YYYY-MM-DD strings, compared as UTC days) ────────────────

export function addDays(date: string, n: number): string {
  const d = new Date(date + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export function diffDays(from: string, to: string): number {
  const a = Date.parse(from + 'T00:00:00Z')
  const b = Date.parse(to + 'T00:00:00Z')
  return Math.round((b - a) / 86_400_000)
}

// ── Quests ──────────────────────────────────────────────────────────

export function isHabitActiveOn(habit: Habit, date: string): boolean {
  return habit.active_from <= date && (habit.archived_on === null || date < habit.archived_on)
}

/** Active quests that count toward the day's bar (optional quests never do). */
export function requiredHabitsOn(habits: Habit[], date: string): Habit[] {
  return habits.filter((h) => !h.optional && isHabitActiveOn(h, date))
}

export function activeHabitsOn(habits: Habit[], date: string): Habit[] {
  return habits
    .filter((h) => isHabitActiveOn(h, date))
    .sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name))
}

/**
 * Today's day-level bonus XP: the streak bonus and any milestone once the day
 * counts, and the perfect-day bonus. Quest XP is on top of this.
 */
export function todayBonusXp(s: Pick<GameState, 'todayCounts' | 'currentStreak' | 'todayDone' | 'todayTotal'>): number {
  let xp = 0
  if (s.todayCounts) {
    xp += Math.min(s.currentStreak, RULES.streakXpCapDays) * RULES.streakXpPerDay
    xp += RULES.milestones[s.currentStreak] ?? 0
  }
  if (s.todayTotal > 0 && s.todayDone >= s.todayTotal) xp += RULES.perfectDayXp
  return xp
}

/**
 * XP a single quest pays when ticked. `bonus` is the character bonus
 * (Sworn Foe, Home Ground, mastery) from lib/character.ts, fixed at
 * completion time like the rest of the award.
 */
export function questXp(habit: Pick<Habit, 'xp_value' | 'type'>, count: number | null, bonus = 0): number {
  const extra = habit.type === 'count' ? Math.max((count ?? 1) - 1, 0) : 0
  return habit.xp_value + extra * RULES.countStepXp + bonus
}

/** Quests needed for a day to count toward the streak. */
export function dayTarget(total: number, hardMode: boolean): number {
  if (total <= 0) return 0
  return hardMode ? total : Math.max(1, Math.ceil(total * RULES.normalBar))
}

/** A program's mode. Rows from before migration 008 only have `hard_mode`. */
export function programMode(p: Pick<Program, 'mode' | 'hard_mode'>): ProgramMode {
  return p.mode ?? (p.hard_mode ? 'hard' : 'normal')
}

/** Lives a Last Stand run starts with. */
export function programLives(p: Pick<Program, 'lives'>): number {
  return p.lives ?? RULES.lastStandLives
}

// ── Levels ──────────────────────────────────────────────────────────
// Level L starts at 50·L·(L−1) XP: 0, 100, 300, 600, 1000 …
// so level L takes 100·L XP to clear.

export function levelStartXp(level: number): number {
  return 50 * level * (level - 1)
}

export function levelFromXp(xp: number): number {
  const level = Math.floor((1 + Math.sqrt(1 + (4 * Math.max(xp, 0)) / 50)) / 2)
  return Math.max(1, level)
}

// ── Game state ──────────────────────────────────────────────────────

interface ComputeInput {
  habits: Habit[]
  summaries: SummaryMap
  programs: Program[]
  today: string
  /** First day of the current season; season XP is XP earned from this day on. */
  seasonStart?: string
  /** Numbers perks change (lib/trailcraft perkEffects). Defaults to RULES. */
  tuning?: { maxFreezes?: number; recoverDays?: number }
  /** XP earned outside quests (Trophies), by day. */
  extraXp?: Record<string, number>
}

interface Run {
  program: Program
  run: number
  daysHit: number
  restarts: number
  completedOn: string | null
  /** Last Stand: lives left, and the date and day number the last one was lost. */
  livesLeft: number
  fallenOn: string | null
  fallenOnDay: number | null
  /** One mark per finished day of the run, oldest first. */
  marks: DayMark[]
}

const EMPTY_DAY: DaySummary = { done: 0, baseXp: 0 }
const MAX_DAYS = 3660

function firstDay(summaries: SummaryMap, programs: Program[], today: string): string {
  let first = today
  for (const date of Object.keys(summaries)) if (date < first) first = date
  for (const p of programs) if (p.start_date < first) first = p.start_date
  return diffDays(first, today) > MAX_DAYS ? addDays(today, -MAX_DAYS) : first
}

function lastDayOf(run: Run): string {
  return addDays(run.program.start_date, run.program.length_days - 1)
}

/** The program run that applies on `date`, if any. */
function runOn(runs: Run[], date: string): Run | null {
  for (const r of runs) {
    const p = r.program
    if (date < p.start_date) continue
    if (p.ended_on !== null && date > p.ended_on) continue
    if (r.completedOn !== null && date > r.completedOn) continue
    if (r.fallenOn !== null && date > r.fallenOn) continue
    if (programMode(p) !== 'hard' && date > lastDayOf(r)) continue
    return r
  }
  return null
}

export function computeGameState({ habits, summaries, programs, today, seasonStart, tuning, extraXp }: ComputeInput): GameState {
  const maxFreezes = tuning?.maxFreezes ?? RULES.maxFreezes
  const recoverDays = tuning?.recoverDays ?? RULES.recoverDays
  const runs: Run[] = [...programs]
    .sort((a, b) => b.start_date.localeCompare(a.start_date))
    .map((program) => ({
      program,
      run: 0,
      daysHit: 0,
      restarts: 0,
      completedOn: null,
      livesLeft: programLives(program),
      fallenOn: null,
      fallenOnDay: null,
      marks: [],
    }))

  let xp = 0
  let streak = 0
  let best = 0
  let freezes = 0
  const frozenDays: string[] = []
  let todayDone = 0
  let todayTotal = 0
  let todayTarget = 0
  let todayCounts = false
  let drops: PendingDrop[] = []
  const countedDays: string[] = []
  const programsCompleted: string[] = []

  let xpBeforeSeason = 0
  const start = firstDay(summaries, programs, today)
  for (let date = start; date <= today; date = addDays(date, 1)) {
    if (date === seasonStart) xpBeforeSeason = xp
    const day = summaries[date] ?? EMPTY_DAY
    const total = requiredHabitsOn(habits, date).length
    const run = runOn(runs, date)
    const mode = run ? programMode(run.program) : 'normal'
    const hard = mode === 'hard'
    const target = dayTarget(total, hard)
    const counts = total > 0 && day.done >= target
    const isToday = date === today
    if (run && !isToday) run.marks.push(total === 0 ? 'rest' : counts ? 'hit' : 'miss')

    // An unrecovered drop is gone for good once its window has passed.
    drops = drops.filter((d) => date <= d.recoverBy)

    xp += day.baseXp + (extraXp?.[date] ?? 0)
    if (total > 0 && day.done >= total) xp += RULES.perfectDayXp

    if (isToday) {
      todayDone = day.done
      todayTotal = total
      todayTarget = target
      todayCounts = counts
    }

    if (counts) {
      countedDays.push(date)
      streak += 1
      best = Math.max(best, streak)
      xp += Math.min(streak, RULES.streakXpCapDays) * RULES.streakXpPerDay
      xp += RULES.milestones[streak] ?? 0
      if (mode === 'normal' && streak % RULES.freezeEvery === 0 && freezes < maxFreezes) freezes += 1
      if (run) {
        run.run += 1
        run.daysHit += 1
      }
      for (const d of drops) xp += d.amount
      drops = []
    } else if (total > 0 && !isToday) {
      // A finished day that missed the bar. Today is still in progress.
      if (hard && run) {
        // The drop is left on this day; an earlier drop whose window ends
        // today is lost at the start of tomorrow.
        const amount = Math.min(xp, RULES.hardDropXp)
        xp -= amount
        if (amount > 0) drops.push({ amount, missedOn: date, recoverBy: addDays(date, recoverDays) })
        streak = 0
        run.run = 0
        run.restarts += 1
      } else if (mode === 'last_stand' && run) {
        streak = 0
        run.livesLeft = Math.max(0, run.livesLeft - 1)
        if (run.livesLeft === 0) {
          run.fallenOn = date
          run.fallenOnDay = diffDays(run.program.start_date, date) + 1
        }
      } else if (freezes > 0 && streak > 0) {
        freezes -= 1
        frozenDays.push(date)
      } else {
        streak = 0
      }
    }

    // Program completion: Hard Mode needs `length` counted days in a row;
    // Normal and Last Stand complete once the last calendar day is over or met.
    if (run && run.completedOn === null && run.fallenOn === null) {
      const p = run.program
      const done = hard
        ? run.run >= p.length_days
        : date === lastDayOf(run) && (!isToday || counts)
      if (done) {
        run.completedOn = date
        programsCompleted.push(date)
        xp += Math.round((RULES.programCompleteXp * run.daysHit) / p.length_days)
      }
    }
  }

  const level = levelFromXp(xp)
  const seasonBegun = seasonStart !== undefined && seasonStart >= start
  return {
    totalXp: xp,
    seasonXp: Math.max(0, xp - (seasonBegun ? xpBeforeSeason : 0)),
    level,
    xpIntoLevel: xp - levelStartXp(level),
    xpForLevel: levelStartXp(level + 1) - levelStartXp(level),
    currentStreak: streak,
    bestStreak: best,
    freezes,
    frozenDays,
    todayDone,
    todayTotal,
    todayTarget,
    todayCounts,
    program: currentProgram(runs, today, todayCounts),
    pendingDrop: pendingTotal(drops.filter((d) => d.recoverBy >= today)),
    countedDays,
    programsCompleted,
  }
}

/** Drops still open, as one: their total, the first miss, the soonest deadline. */
function pendingTotal(drops: PendingDrop[]): PendingDrop | null {
  if (drops.length === 0) return null
  return {
    amount: drops.reduce((s, d) => s + d.amount, 0),
    missedOn: drops[0].missedOn,
    recoverBy: drops.reduce((m, d) => (d.recoverBy < m ? d.recoverBy : m), drops[0].recoverBy),
  }
}

/** Progress of the program shown on the dashboard: the active one, or one finished today. */
function currentProgram(runs: Run[], today: string, todayCounts: boolean): ProgramProgress | null {
  const r = runs.find((x) => x.program.status === 'active' && x.program.start_date <= today)
  if (!r) return null
  const p = r.program
  const mode = programMode(p)
  const completed = r.completedOn !== null
  let day: number
  if (completed) day = p.length_days
  else if (r.fallenOnDay !== null) day = r.fallenOnDay
  else if (mode === 'hard') day = r.run + (todayCounts ? 0 : 1)
  else day = diffDays(p.start_date, today) + 1
  const lastStand = mode === 'last_stand'
  return {
    id: p.id,
    name: p.name,
    mode,
    hardMode: mode === 'hard',
    length: p.length_days,
    day: Math.min(Math.max(day, 1), p.length_days),
    daysHit: r.daysHit,
    restarts: r.restarts,
    completed,
    completedOn: r.completedOn,
    lives: lastStand ? programLives(p) : null,
    livesLeft: lastStand ? r.livesLeft : null,
    fallenOnDay: r.fallenOnDay,
    marks: r.marks,
  }
}
