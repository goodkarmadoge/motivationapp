// Character rules: the Ranger's domains, attributes, habit mastery, rank
// and seasons, and the quest bonuses they grant. Like lib/game.ts this is
// a pure module — every value is derived from stored history, nothing
// here is saved. Numbers live in CHARACTER so tests and docs can cite them.

import type { Domain, Habit } from '../types/game'
import { addDays, diffDays } from './game'

export const CHARACTER = {
  /** Attributes read this many days of history, today included. */
  windowDays: 66,
  /** Share of days that earns a 20: doing a domain's quests on ~70% of days. */
  targetShare: 0.7,
  /** Devotion follows game days, not every day: ~2–3 games a week earns a 20. */
  devotionShare: 0.35,
  minAttr: 1,
  maxAttr: 20,
  /** A count quest weighs its count, up to this. */
  maxCountWeight: 3,
  /** Points one true weekly-recap flag is worth. */
  weeklyFlagPoints: 3,
  foeBonusXp: 2,
  homeGroundBonusXp: 1,
  masteryBonusXp: 1,
  masteryBonusLevel: 5,
  seasonDays: 66,
  /** Levels that open a second and third Sworn Foe / Home Ground slot. */
  slotLevels: [6, 10],
  maxTagLength: 24,
  /** A new habit's target counts at least this many days, so one tick can't max a stat. */
  minTargetDays: 14,
  /** Rating points per trait point (one plain quest done = 10). */
  ratingPerPoint: 10,
  /** "This week" for the rating's gain arrow. */
  ratingWeekDays: 7,
} as const

export const DOMAINS: Record<Domain, { label: string; blurb: string }> = {
  hearth: { label: 'Hearth', blurb: 'Food, coffee, the kitchen.' },
  court: { label: 'Court', blurb: 'Training and sport.' },
  trail: { label: 'Trail', blurb: 'Walks, steps, water.' },
  desk: { label: 'Desk', blurb: 'Deep work and reading.' },
  stillness: { label: 'Stillness', blurb: 'Meditation and reflection.' },
  company: { label: 'Company', blurb: 'Friends and hosting.' },
  devotion: { label: 'Devotion', blurb: 'Following your team.' },
}

/** Home Grounds unlock in this order (decided: Hearth, then Court at level 6). */
export const HOME_GROUND_PATH: Domain[] = ['hearth', 'court']

/** The five traits on the Hero sheet. */
export type Attribute = 'wisdom' | 'confidence' | 'strength' | 'discipline' | 'focus'

export const ATTRIBUTES: { key: Attribute; label: string; blurb: string }[] = [
  { key: 'wisdom', label: 'Wisdom', blurb: 'Stillness quests, reading and evening reflections.' },
  { key: 'confidence', label: 'Confidence', blurb: 'Company quests, social and hosted weeks, game days followed.' },
  { key: 'strength', label: 'Strength', blurb: 'Court and Trail quests; gym and cardio weeks.' },
  { key: 'discipline', label: 'Discipline', blurb: 'Hearth quests: the kitchen and the small daily things. Cooking counts extra.' },
  { key: 'focus', label: 'Focus', blurb: 'Desk quests: deep work and reading.' },
]

/** What a quest feeds: the five traits, plus Bond, which only Karma reads (gift luck). */
export type Channel = Attribute | 'bond'
const CHANNELS: Channel[] = ['wisdom', 'confidence', 'strength', 'discipline', 'focus', 'bond']

const DOMAIN_ATTRIBUTE: Record<Domain, Attribute> = {
  hearth: 'discipline',
  court: 'strength',
  trail: 'strength',
  desk: 'focus',
  stillness: 'wisdom',
  company: 'confidence',
  devotion: 'confidence',
}

/** Walking Karma feeds Bond as well as Strength. */
const BOND_LEGACY_KEY = 'habit_walk_karma'
/** Reading feeds Wisdom as well as Focus. */
const WISDOM_LEGACY_KEY = 'habit_read_podcast'

export const MASTERY_THRESHOLDS = [1, 7, 21, 45, 66, 150, 365] as const

export const RANKS = [
  { tier: 1, name: 'Ember', min: 0 },
  { tier: 2, name: 'Kindled', min: 500 },
  { tier: 3, name: 'Tempered', min: 1500 },
  { tier: 4, name: 'Forged', min: 3000 },
  { tier: 5, name: 'Gilded', min: 5000 },
  { tier: 6, name: 'Radiant', min: 8000 },
] as const

// ── Inputs ──────────────────────────────────────────────────────────

/** One done quest on one day. */
export interface CompletionRow {
  habitId: string
  date: string
  count: number | null
}

export interface WeeklyFlags {
  week_start: string
  had_social_event: boolean | null
  did_pickleball_cardio: boolean | null
  planned_hosted_event: boolean | null
  gym_4_plus_times: boolean | null
}

export interface CharacterProfile {
  swornFoes: string[]
  homeGrounds: Domain[]
}

export interface AttributesInput {
  habits: Habit[]
  /** Done quests; rows outside the window are ignored. */
  completions: CompletionRow[]
  weekly: WeeklyFlags[]
  /** Days with an evening reflection written. */
  reflectionDays: string[]
  today: string
}

// ── Attributes ──────────────────────────────────────────────────────

export function completionWeight(habit: Pick<Habit, 'type'>, count: number | null): number {
  if (habit.type !== 'count') return 1
  return Math.min(Math.max(count ?? 1, 1), CHARACTER.maxCountWeight)
}

/** 1 + 19 × points / target, rounded and clamped to 1..20. */
export function attributeScore(points: number, target: number): number {
  if (target <= 0) return CHARACTER.minAttr
  const raw = 1 + Math.round((19 * points) / target)
  return Math.min(Math.max(raw, CHARACTER.minAttr), CHARACTER.maxAttr)
}

/** Days of the window (ending today) on which the habit was active. */
function activeDaysInWindow(habit: Habit, windowStart: string, today: string): number {
  const from = habit.active_from > windowStart ? habit.active_from : windowStart
  const end = habit.archived_on && habit.archived_on <= today ? addDays(habit.archived_on, -1) : today
  return end < from ? 0 : diffDays(from, end) + 1
}

/** The traits a quest feeds (Bond is not a trait; see channelsOf). */
export function attributesOf(habit: Habit): Attribute[] {
  return channelsOf(habit).filter((c): c is Attribute => c !== 'bond')
}

function channelsOf(habit: Habit): Channel[] {
  const out: Channel[] = []
  if (habit.domain) out.push(DOMAIN_ATTRIBUTE[habit.domain])
  if (habit.legacy_key === BOND_LEGACY_KEY) out.push('bond')
  if (habit.legacy_key === WISDOM_LEGACY_KEY && !out.includes('wisdom')) out.push('wisdom')
  return out
}

function zero(): Record<Channel, number> {
  return Object.fromEntries(CHANNELS.map((c) => [c, 0])) as Record<Channel, number>
}

/** Points earned per channel between two days (inclusive). */
function channelPoints(input: AttributesInput, from: string, to: string): Record<Channel, number> {
  const { habits, completions, weekly, reflectionDays } = input
  const inRange = (d: string) => d >= from && d <= to
  const points = zero()
  const byId = new Map(habits.map((h) => [h.id, h]))
  for (const c of completions) {
    const h = byId.get(c.habitId)
    if (!h || !inRange(c.date)) continue
    const w = completionWeight(h, c.count)
    for (const ch of channelsOf(h)) points[ch] += w
  }
  const recaps = weekly.filter((w) => inRange(w.week_start))
  const flagPoints = (key: keyof Omit<WeeklyFlags, 'week_start'>) =>
    recaps.filter((w) => w[key]).length * CHARACTER.weeklyFlagPoints
  points.strength += flagPoints('did_pickleball_cardio') + flagPoints('gym_4_plus_times')
  points.confidence += flagPoints('had_social_event') + flagPoints('planned_hosted_event')
  points.wisdom += new Set(reflectionDays.filter(inRange)).size
  return points
}

/** Every channel's 1–20 score over the last 66 days. */
function channelScores(input: AttributesInput): Record<Channel, number> {
  const { habits, today } = input
  const windowStart = addDays(today, -(CHARACTER.windowDays - 1))
  const points = channelPoints(input, windowStart, today)
  const target = zero()
  for (const h of habits) {
    const active = activeDaysInWindow(h, windowStart, today)
    if (active === 0) continue
    const days = Math.max(active, CHARACTER.minTargetDays)
    const share = h.domain === 'devotion' ? CHARACTER.devotionShare : CHARACTER.targetShare
    for (const ch of channelsOf(h)) target[ch] += days * share
  }
  const weeks = Math.ceil(CHARACTER.windowDays / 7)
  const flagTarget = weeks * CHARACTER.targetShare * CHARACTER.weeklyFlagPoints
  target.strength += 2 * flagTarget
  target.confidence += 2 * flagTarget
  target.wisdom += CHARACTER.windowDays * CHARACTER.targetShare

  const out = zero()
  for (const ch of CHANNELS) out[ch] = attributeScore(points[ch], target[ch])
  return out
}

/** Form: each trait 1–20 over the last 66 days. */
export function computeAttributes(input: AttributesInput): Record<Attribute, number> {
  const s = channelScores(input)
  return { wisdom: s.wisdom, confidence: s.confidence, strength: s.strength, discipline: s.discipline, focus: s.focus }
}

/** Bond (Walk Karma, 1–20 over 66 days): Karma's gift luck reads it. Not shown as a trait. */
export function computeBond(input: AttributesInput): number {
  return channelScores(input).bond
}

export interface TraitRating {
  /** Lifetime rating: every point ever earned × ratingPerPoint. Never goes down. */
  rating: number
  /** Rating gained in the last 7 days, today included. */
  gained: number
  /** 1–20 over the last 66 days. */
  form: number
}

/** The Hero sheet: lifetime rating, this week's gain and current form per trait. */
export function traitRatings(input: AttributesInput): Record<Attribute, TraitRating> {
  const all = channelPoints(input, '0000-01-01', input.today)
  const week = channelPoints(input, addDays(input.today, -(CHARACTER.ratingWeekDays - 1)), input.today)
  const form = computeAttributes(input)
  const out = {} as Record<Attribute, TraitRating>
  for (const a of ATTRIBUTES) {
    out[a.key] = {
      rating: Math.round(all[a.key] * CHARACTER.ratingPerPoint),
      gained: Math.round(week[a.key] * CHARACTER.ratingPerPoint),
      form: form[a.key],
    }
  }
  return out
}

// ── Mastery ─────────────────────────────────────────────────────────

/** Mastery 0..7 from lifetime completions (count quests add their count). */
export function masteryLevel(total: number): number {
  return MASTERY_THRESHOLDS.filter((t) => total >= t).length
}

/** Completions still needed for the next mastery level, or null at the top. */
export function masteryToNext(total: number): number | null {
  const next = MASTERY_THRESHOLDS.find((t) => total < t)
  return next === undefined ? null : next - total
}

export function lifetimeTotals(habits: Habit[], completions: CompletionRow[]): Record<string, number> {
  const byId = new Map(habits.map((h) => [h.id, h]))
  const out: Record<string, number> = {}
  for (const c of completions) {
    const h = byId.get(c.habitId)
    if (!h) continue
    out[c.habitId] = (out[c.habitId] ?? 0) + (h.type === 'count' ? Math.max(c.count ?? 1, 1) : 1)
  }
  return out
}

// ── Rank and seasons ────────────────────────────────────────────────

export function rankFor(seasonXp: number) {
  let i = 0
  while (i + 1 < RANKS.length && seasonXp >= RANKS[i + 1].min) i += 1
  const next = RANKS[i + 1] ?? null
  return { ...RANKS[i], next: next ? { name: next.name, min: next.min } : null }
}

/**
 * Seasons are 66-day blocks, aligned to the active program if there is
 * one, otherwise rolling from the first quest day.
 */
export function seasonFor(anchor: string | null, today: string): { number: number; start: string; end: string } {
  if (!anchor || anchor > today) return { number: 1, start: today, end: addDays(today, CHARACTER.seasonDays - 1) }
  const n = Math.floor(diffDays(anchor, today) / CHARACTER.seasonDays)
  const start = addDays(anchor, n * CHARACTER.seasonDays)
  return { number: n + 1, start, end: addDays(start, CHARACTER.seasonDays - 1) }
}

// ── Slots and bonuses ───────────────────────────────────────────────

/** Sworn Foe and Home Ground slots: 1, then +1 at levels 6 and 10. */
export function slotsForLevel(level: number): number {
  return 1 + CHARACTER.slotLevels.filter((l) => level >= l).length
}

/** Home Grounds earned at this level, following the decided path. */
export function homeGroundsForLevel(level: number): Domain[] {
  return HOME_GROUND_PATH.slice(0, slotsForLevel(level))
}

export function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, CHARACTER.maxTagLength)
}

export function fightsFoe(habit: Pick<Habit, 'tags'>, swornFoes: string[]): boolean {
  const foes = new Set(swornFoes.map(normalizeTag))
  return (habit.tags ?? []).some((t) => foes.has(normalizeTag(t)))
}

export interface BonusLine {
  label: string
  xp: number
}

/** The character bonus a quest pays when ticked, itemised. */
export function questBonus(
  habit: Pick<Habit, 'tags' | 'domain'>,
  profile: CharacterProfile,
  lifetimeTotal: number
): BonusLine[] {
  const lines: BonusLine[] = []
  if (fightsFoe(habit, profile.swornFoes)) lines.push({ label: 'Sworn Foe', xp: CHARACTER.foeBonusXp })
  if (habit.domain && profile.homeGrounds.includes(habit.domain)) {
    lines.push({ label: 'Home Ground', xp: CHARACTER.homeGroundBonusXp })
  }
  if (masteryLevel(lifetimeTotal) >= CHARACTER.masteryBonusLevel) {
    lines.push({ label: 'Mastery', xp: CHARACTER.masteryBonusXp })
  }
  return lines
}

export function bonusXp(lines: BonusLine[]): number {
  return lines.reduce((s, l) => s + l.xp, 0)
}

// ── Karma's mood ────────────────────────────────────────────────────

export type KarmaMood = 'asleep' | 'alert' | 'proud' | 'zoomies' | 'waiting' | 'sunglasses'

/** Walk Karma not done by this local hour → she waits by the door. */
export const KARMA_WAITING_HOUR = 16

export function karmaMood(input: {
  done: number
  total: number
  counts: boolean
  walkDone: boolean | null
  hour: number
}): KarmaMood {
  const { done, total, counts, walkDone, hour } = input
  if (total > 0 && done >= total) return 'zoomies'
  if (walkDone === false && hour >= KARMA_WAITING_HOUR) return 'waiting'
  if (counts) return 'proud'
  if (done === 0) return 'asleep'
  return 'alert'
}

// ── History helpers ─────────────────────────────────────────────────

/** First day the season counts from: the active program's start, else the first quest day. */
export function seasonAnchor(
  programs: { status: string; start_date: string }[],
  historyDates: string[],
  today: string
): string | null {
  const active = programs.find((p) => p.status === 'active' && p.start_date <= today)
  if (active) return active.start_date
  let first: string | null = null
  for (const d of historyDates) if (d <= today && (first === null || d < first)) first = d
  return first
}

/** Stored history with one day replaced by what is on screen now. */
export function historyWithDay(
  rows: CompletionRow[],
  date: string,
  day: Record<string, { done: boolean; count: number | null }>
): CompletionRow[] {
  const out = rows.filter((r) => r.date !== date)
  for (const [habitId, e] of Object.entries(day)) if (e.done) out.push({ habitId, date, count: e.count })
  return out
}

/**
 * Days in a row a quest has been done, ending today, or yesterday if
 * today isn't ticked yet (so the badge doesn't drop to 0 each morning).
 */
export function habitStreak(rows: CompletionRow[], habitId: string, today: string): number {
  const days = new Set(rows.filter((r) => r.habitId === habitId).map((r) => r.date))
  let day = days.has(today) ? today : addDays(today, -1)
  let n = 0
  while (days.has(day)) {
    n += 1
    day = addDays(day, -1)
  }
  return n
}
