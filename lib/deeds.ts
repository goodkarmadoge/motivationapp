// Deeds, Weekly Trials and the season recap. Pure like the other rule
// modules: tiered deeds and trial progress are derived from history. The
// only stored results are claimed Trophies and one-off deeds (unlocks).
// Numbers live in DEEDS_RULES.

import type { Domain, Habit, HistoryRow, SummaryMap } from '../types/game'
import { RULES, addDays, questXp, requiredHabitsOn } from './game'
import { weekStartISO } from './habits'
import { seededPick } from './trailcraft'
import { attributesOf, lifetimeTotals, type Attribute } from './character'

export const DEEDS_RULES = {
  /** Season XP a Trophy adds on the day it is claimed. */
  trophyXp: 30,
  tierNames: ['I', 'II', 'III'] as const,
} as const

// ── Weekly Trials ───────────────────────────────────────────────────

export interface TrialInput {
  habits: Habit[]
  completions: HistoryRow[]
  summaries: SummaryMap
  weekStart: string
  /** Days after this are not counted (the week may still be running). */
  today: string
}

interface TrialDef {
  key: string
  name: string
  goal: number
  /** What to do, in a few words. */
  task: string
  /** Trophy flavour text. */
  flavour: string
  /** Only offered when these built-in quests exist (legacy keys), or always. */
  needs?: string[]
  /** Only offered when a quest in this domain exists. */
  domain?: Domain
  measure: (input: TrialInput) => number
}

export interface Trial {
  key: string
  name: string
  task: string
  flavour: string
  goal: number
  progress: number
  done: boolean
  weekStart: string
  weekEnd: string
}

function weekDays(input: TrialInput): string[] {
  const out: string[] = []
  for (let i = 0; i < 7; i++) {
    const d = addDays(input.weekStart, i)
    if (d <= input.today) out.push(d)
  }
  return out
}

function inWeek(input: TrialInput) {
  const days = new Set(weekDays(input))
  return input.completions.filter((c) => days.has(c.date))
}

/** Done days (or summed counts, for count quests) of one built-in quest this week. */
function legacyTotal(key: string, sumCounts: boolean) {
  return (input: TrialInput) => {
    const ids = new Set(input.habits.filter((h) => h.legacy_key === key).map((h) => h.id))
    return inWeek(input)
      .filter((c) => ids.has(c.habitId))
      .reduce((s, c) => s + (sumCounts ? Math.max(c.count ?? 1, 1) : 1), 0)
  }
}

function domainTotal(domain: Domain) {
  return (input: TrialInput) => {
    const ids = new Set(input.habits.filter((h) => h.domain === domain).map((h) => h.id))
    return inWeek(input).filter((c) => ids.has(c.habitId)).length
  }
}

/** Days this week where `share` of the required quests were done. */
function daysAtShare(share: 'half' | 'all') {
  return (input: TrialInput) =>
    weekDays(input).filter((d) => {
      const total = requiredHabitsOn(input.habits, d).length
      const done = input.summaries[d]?.done ?? 0
      return total > 0 && done >= (share === 'all' ? total : Math.ceil(total / 2))
    }).length
}

export const TRIALS: TrialDef[] = [
  { key: 'iron_week', name: 'Iron Week', goal: 4, task: 'Train at the gym 4 times', flavour: 'A plate, chipped at the rim. You know which rep did that.', needs: ['habit_gym'], measure: legacyTotal('habit_gym', false) },
  { key: 'kitchen_week', name: 'Kitchen Week', goal: 6, task: 'Cook 6 meals', flavour: 'A wooden spoon, scorched on one side. Karma has opinions about it.', needs: ['habit_cook_meal'], measure: legacyTotal('habit_cook_meal', true) },
  { key: 'long_roads', name: 'Long Roads', goal: 5, task: 'Hit 10K steps on 5 days', flavour: 'A worn bootlace, tied in a knot only you can undo.', needs: ['habit_10k_steps'], measure: legacyTotal('habit_10k_steps', false) },
  { key: 'deep_work', name: 'Deep Work', goal: 12, task: 'Log 12 hours of focus', flavour: 'A pencil worn to the ferrule. The rest went into the work.', needs: ['habit_focus_work'], measure: legacyTotal('habit_focus_work', true) },
  { key: 'still_water', name: 'Still Water', goal: 6, task: 'Meditate on 6 days', flavour: 'A smooth grey stone. 0417 is scratched on the back.', needs: ['habit_meditation'], measure: legacyTotal('habit_meditation', false) },
  { key: 'hearth_week', name: 'Hearth Week', goal: 15, task: 'Finish 15 Hearth quests', flavour: 'A mug with a hairline crack. It still holds the good coffee.', domain: 'hearth', measure: domainTotal('hearth') },
  { key: 'clean_sweep', name: 'Clean Sweep', goal: 3, task: 'Finish every quest on 3 days', flavour: 'A broom bristle, kept for luck. Nobody asks.', measure: daysAtShare('all') },
  { key: 'seven_for_seven', name: 'Seven Fires', goal: 7, task: 'Make every day count this week', flavour: 'Seven stones from seven campfires, still faintly warm.', measure: daysAtShare('half') },
]

/** The trials this set of habits can play. */
export function availableTrials(habits: Habit[]): TrialDef[] {
  const live = habits.filter((h) => !h.archived_on && !h.optional)
  if (live.length === 0) return []
  const keys = new Set(live.map((h) => h.legacy_key))
  const domains = new Set(live.map((h) => h.domain))
  return TRIALS.filter((t) => (!t.needs || t.needs.every((k) => keys.has(k))) && (!t.domain || domains.has(t.domain)))
}

/** This week's trial: one per week, the same on every device. */
export function trialFor(input: Omit<TrialInput, 'weekStart'>): Trial | null {
  const weekStart = weekStartISO(input.today)
  const def = seededPick(availableTrials(input.habits), `trial:${weekStart}`)
  if (!def) return null
  const progress = def.measure({ ...input, weekStart })
  return {
    key: def.key,
    name: def.name,
    task: def.task,
    flavour: def.flavour,
    goal: def.goal,
    progress: Math.min(progress, def.goal),
    done: progress >= def.goal,
    weekStart,
    weekEnd: addDays(weekStart, 6),
  }
}

export function trialByKey(key: string): Pick<TrialDef, 'key' | 'name' | 'flavour' | 'task'> | null {
  return TRIALS.find((t) => t.key === key) ?? null
}

export function trophyKey(weekStart: string): string {
  return `trophy:${weekStart}`
}

export interface Trophy {
  weekStart: string
  trial: string
  /** Day it was claimed; its XP counts on this day. */
  on: string
  xp: number
}

/** Trophy XP by day, for computeGameState's extraXp. */
export function trophyXpByDay(trophies: Trophy[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const t of trophies) out[t.on] = (out[t.on] ?? 0) + t.xp
  return out
}

// ── Deeds ───────────────────────────────────────────────────────────

export interface DeedInput {
  habits: Habit[]
  completions: HistoryRow[]
  /** Days that met the bar, any order. */
  countedDays: string[]
  /** Days programs were completed. */
  programsCompleted: string[]
  trophies: Trophy[]
  /** One-off deeds already stored: key → day earned. */
  oneOffs: Record<string, string>
}

interface DeedDef {
  key: string
  name: string
  /** How progress is counted, short. */
  unit: string
  tiers: [number, number, number]
}

export const TIERED_DEEDS: DeedDef[] = [
  { key: 'wayfarer', name: 'Wayfarer', unit: 'days counted', tiers: [7, 30, 100] },
  { key: 'unbroken', name: 'Unbroken', unit: 'days in a row', tiers: [7, 21, 66] },
  { key: 'many_paths', name: 'Many Paths', unit: 'quests done', tiers: [100, 500, 2000] },
  { key: 'hearthkeeper', name: 'Hearthkeeper', unit: 'Hearth quests', tiers: [25, 100, 365] },
  { key: 'finisher', name: 'Finisher', unit: 'programs finished', tiers: [1, 3, 5] },
  { key: 'trophy_hunter', name: 'Trophy Hunter', unit: 'trophies', tiers: [1, 4, 12] },
]

export const ONE_OFF_DEEDS: Record<string, { name: string; line: string }> = {
  'deed:ate-the-map': { name: 'Karma Ate the Map', line: 'Rolled a natural 1.' },
}

export interface Deed {
  key: string
  name: string
  unit: string
  value: number
  /** 0 (none) to 3. */
  tier: number
  /** Next tier's goal, or null at the top. */
  next: number | null
  /** Day each earned tier was reached, in order. */
  earnedOn: string[]
  oneOff: boolean
}

/** Day the running total of dated events first reaches each goal. */
function datesReached(dates: string[], goals: readonly number[]): string[] {
  const sorted = [...dates].sort()
  return goals.filter((g) => sorted.length >= g).map((g) => sorted[g - 1])
}

/** Day each run-length goal was first reached by consecutive counted days. */
function runsReached(countedDays: string[], goals: readonly number[]): string[] {
  const sorted = [...new Set(countedDays)].sort()
  const out: string[] = []
  let run = 0
  let prev: string | null = null
  for (const d of sorted) {
    run = prev !== null && addDays(prev, 1) === d ? run + 1 : 1
    prev = d
    while (out.length < goals.length && run >= goals[out.length]) out.push(d)
  }
  return out
}

/** Longest run of consecutive counted days between two dates. */
export function longestRun(countedDays: string[], from: string, to: string): number {
  let best = 0
  let run = 0
  let prev: string | null = null
  for (const d of [...new Set(countedDays)].filter((x) => x >= from && x <= to).sort()) {
    run = prev !== null && addDays(prev, 1) === d ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}

function questDates(input: DeedInput, domain?: Domain): string[] {
  const byId = new Map(input.habits.map((h) => [h.id, h]))
  return input.completions
    .filter((c) => {
      const h = byId.get(c.habitId)
      return h && !h.optional && (!domain || h.domain === domain)
    })
    .map((c) => c.date)
}

export function computeDeeds(input: DeedInput): Deed[] {
  const dated: Record<string, string[]> = {
    wayfarer: [...new Set(input.countedDays)],
    many_paths: questDates(input),
    hearthkeeper: questDates(input, 'hearth'),
    finisher: input.programsCompleted,
    trophy_hunter: input.trophies.map((t) => t.on),
  }
  const tiered = TIERED_DEEDS.map((d): Deed => {
    const earnedOn = d.key === 'unbroken' ? runsReached(input.countedDays, d.tiers) : datesReached(dated[d.key], d.tiers)
    const value = d.key === 'unbroken' ? longestRun(input.countedDays, '0000-01-01', '9999-12-31') : dated[d.key].length
    return { key: d.key, name: d.name, unit: d.unit, value, tier: earnedOn.length, next: d.tiers[earnedOn.length] ?? null, earnedOn, oneOff: false }
  })
  const oneOffs = Object.entries(ONE_OFF_DEEDS).map(([key, d]): Deed => {
    const on = input.oneOffs[key]
    return { key, name: d.name, unit: d.line, value: on ? 1 : 0, tier: on ? 1 : 0, next: on ? null : 1, earnedOn: on ? [on] : [], oneOff: true }
  })
  return [...tiered, ...oneOffs]
}

/** Deeds (and tiers) earned between two days, inclusive. */
export type EarnedDeed = { key: string; name: string; tier: number; oneOff: boolean }

export function deedsEarnedBetween(deeds: Deed[], from: string, to: string): EarnedDeed[] {
  const out: EarnedDeed[] = []
  for (const d of deeds)
    d.earnedOn.forEach((on, i) => {
      if (on >= from && on <= to) out.push({ key: d.key, name: d.name, tier: i + 1, oneOff: d.oneOff })
    })
  return out
}

// ── Season recap ────────────────────────────────────────────────────

export interface SeasonRecap {
  number: number
  start: string
  end: string
  daysHit: number
  bestStreak: number
  topMastery: { habitId: string; name: string; total: number } | null
  /** Quests that fed each attribute this season, most first. */
  attributes: { key: Attribute; points: number }[]
  deeds: EarnedDeed[]
  trophies: number
}

export function seasonRecap(input: DeedInput & { season: { number: number; start: string; end: string }; deeds: Deed[] }): SeasonRecap {
  const { start, end } = input.season
  const inSeason = input.completions.filter((c) => c.date >= start && c.date <= end)
  const totals = lifetimeTotals(input.habits, inSeason)
  const byId = new Map(input.habits.map((h) => [h.id, h]))
  let top: SeasonRecap['topMastery'] = null
  for (const [habitId, total] of Object.entries(totals)) {
    if (!top || total > top.total) top = { habitId, name: byId.get(habitId)?.name ?? 'A quest', total }
  }
  const points = new Map<Attribute, number>()
  for (const c of inSeason) {
    const h = byId.get(c.habitId)
    if (!h) continue
    for (const a of attributesOf(h)) points.set(a, (points.get(a) ?? 0) + 1)
  }
  return {
    number: input.season.number,
    start,
    end,
    daysHit: new Set(input.countedDays.filter((d) => d >= start && d <= end)).size,
    bestStreak: longestRun(input.countedDays, start, end),
    topMastery: top,
    attributes: [...points.entries()].map(([key, p]) => ({ key, points: p })).sort((a, b) => b.points - a.points),
    deeds: deedsEarnedBetween(input.deeds, start, end),
    trophies: input.trophies.filter((t) => t.on >= start && t.on <= end).length,
  }
}

// ── End-of-day summary ──────────────────────────────────────────────

export interface DayQuest {
  habit: Pick<Habit, 'xp_value' | 'type'>
  count: number | null
  /** Character bonus, itemised (lib/character questBonus). */
  bonus: { label: string; xp: number }[]
  rollXp: number
}

/** The day's XP, one line per source, largest first. Streak lines apply once the day counts. */
export function dayXpLines(input: {
  quests: DayQuest[]
  counts: boolean
  streak: number
  perfect: boolean
  trophyXp: number
}): { label: string; xp: number }[] {
  const lines = new Map<string, number>()
  const add = (label: string, xp: number) => {
    if (xp > 0) lines.set(label, (lines.get(label) ?? 0) + xp)
  }
  for (const q of input.quests) {
    add('Quests', questXp(q.habit, q.count, 0))
    for (const b of q.bonus) add(b.label, b.xp)
    add('Trail roll', q.rollXp)
  }
  if (input.counts) {
    add('Streak', Math.min(input.streak, RULES.streakXpCapDays) * RULES.streakXpPerDay)
    add('Milestone', RULES.milestones[input.streak] ?? 0)
  }
  if (input.perfect) add('Perfect day', RULES.perfectDayXp)
  add('Trophy', input.trophyXp)
  return [...lines.entries()].map(([label, xp]) => ({ label, xp })).sort((a, b) => b.xp - a.xp)
}
