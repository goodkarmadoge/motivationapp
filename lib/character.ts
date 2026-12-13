// Character rules: the Ranger's domains, attributes, habit mastery, rank
// and seasons, and the quest bonuses they grant. Like lib/game.ts this is
// a pure module — every value is derived from stored history, nothing
// here is saved. Numbers live in CHARACTER so tests and docs can cite them.

import type { Domain, Habit } from '../types/game'
import { addDays, diffDays } from './game'

export const CHARACTER = {
  /** Attributes read this many days of history, today included. */
  windowDays: 66,
  /** Share of days that earns a 20: doing an ability's quests on ~70% of days. */
  targetShare: 0.7,
  /** Devotion follows game days, not every day: ~2–3 games a week earns a 20. */
  devotionShare: 0.35,
  /** Ability scores run 8 (untrained) to 20 (max), as in D&D. */
  minAttr: 8,
  maxAttr: 20,
  /** Bond (Karma's tricks and gift luck) keeps its own 1–20 scale. */
  minBond: 1,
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
  /** "This week" for an ability's gain arrow. */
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

/** The six D&D abilities on the Hero sheet. */
export type Attribute = 'strength' | 'dexterity' | 'constitution' | 'intelligence' | 'wisdom' | 'charisma'

export const ATTRIBUTES: { key: Attribute; label: string; abbr: string; blurb: string }[] = [
  { key: 'strength', label: 'Strength', abbr: 'STR', blurb: 'Court quests: the gym and sport. Gym weeks (4+ sessions) count extra.' },
  { key: 'dexterity', label: 'Dexterity', abbr: 'DEX', blurb: 'Trail quests: walks and steps. Pickleball and cardio weeks count extra.' },
  { key: 'constitution', label: 'Constitution', abbr: 'CON', blurb: 'Hearth quests and water: meals, cooking, the small daily things.' },
  { key: 'intelligence', label: 'Intelligence', abbr: 'INT', blurb: 'Desk quests: deep work and reading.' },
  { key: 'wisdom', label: 'Wisdom', abbr: 'WIS', blurb: 'Stillness quests, reading and evening reflections.' },
  { key: 'charisma', label: 'Charisma', abbr: 'CHA', blurb: 'Company quests, social and hosted weeks, game days followed.' },
]

/** The D&D modifier for a score: 8 → −1, 10 → 0, 20 → +5. */
export function abilityModifier(score: number): number {
  return Math.floor((score - 10) / 2)
}

/** A modifier as shown on a sheet: "+2", "−1", "+0". */
export function formatModifier(score: number): string {
  const m = abilityModifier(score)
  return m < 0 ? `\u2212${-m}` : `+${m}`
}

/** How full an ability's bar is: 8 → 0, 20 → 1. */
export function abilityFill(score: number): number {
  const { minAttr, maxAttr } = CHARACTER
  return Math.min(Math.max((score - minAttr) / (maxAttr - minAttr), 0), 1)
}

/** What a quest feeds: the six abilities, plus Bond, which only Karma reads (gift luck). */
export type Channel = Attribute | 'bond'
const CHANNELS: Channel[] = ['strength', 'dexterity', 'constitution', 'intelligence', 'wisdom', 'charisma', 'bond']

const DOMAIN_ATTRIBUTE: Record<Domain, Attribute> = {
  hearth: 'constitution',
  court: 'strength',
  trail: 'dexterity',
  desk: 'intelligence',
  stillness: 'wisdom',
  company: 'charisma',
  devotion: 'charisma',
}

/** Built-in quests that feed another channel than their domain's. */
const LEGACY_CHANNELS: Record<string, { replace?: Attribute; add?: Channel }> = {
  /** Drinking water is Constitution, though it sits on the Trail. */
  habit_drink_water: { replace: 'constitution' },
  /** Walking Karma feeds Bond as well as Dexterity. */
  habit_walk_karma: { add: 'bond' },
  /** Reading feeds Wisdom as well as Intelligence. */
  habit_read_podcast: { add: 'wisdom' },
}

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

/** min + (20 − min) × points / target, rounded and clamped to min..20 (min 8 for abilities). */
export function attributeScore(points: number, target: number, min: number = CHARACTER.minAttr): number {
  const max = CHARACTER.maxAttr
  if (target <= 0) return min
  const raw = min + Math.round(((max - min) * points) / target)
  return Math.min(Math.max(raw, min), max)
}

/** Days of the window (ending today) on which the habit was active. */
function activeDaysInWindow(habit: Habit, windowStart: string, today: string): number {
  const from = habit.active_from > windowStart ? habit.active_from : windowStart
  const end = habit.archived_on && habit.archived_on <= today ? addDays(habit.archived_on, -1) : today
  return end < from ? 0 : diffDays(from, end) + 1
}

/** The abilities a quest feeds (Bond is not an ability; see channelsOf). */
export function attributesOf(habit: Habit): Attribute[] {
  return channelsOf(habit).filter((c): c is Attribute => c !== 'bond')
}

function channelsOf(habit: Habit): Channel[] {
  const out: Channel[] = []
  const extra = habit.legacy_key ? LEGACY_CHANNELS[habit.legacy_key] : undefined
  if (extra?.replace) out.push(extra.replace)
  else if (habit.domain) out.push(DOMAIN_ATTRIBUTE[habit.domain])
  if (extra?.add && !out.includes(extra.add)) out.push(extra.add)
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
  points.strength += flagPoints('gym_4_plus_times')
  points.dexterity += flagPoints('did_pickleball_cardio')
  points.charisma += flagPoints('had_social_event') + flagPoints('planned_hosted_event')
  points.wisdom += new Set(reflectionDays.filter(inRange)).size
  return points
}

/** Every channel's 8–20 score over the last 66 days. */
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
  target.strength += flagTarget
  target.dexterity += flagTarget
  target.charisma += 2 * flagTarget
  target.wisdom += CHARACTER.windowDays * CHARACTER.targetShare

  const out = zero()
  for (const ch of CHANNELS) out[ch] = attributeScore(points[ch], target[ch], ch === 'bond' ? CHARACTER.minBond : CHARACTER.minAttr)
  return out
}

/** Each ability's score, 8–20, from the last 66 days. */
export function computeAttributes(input: AttributesInput): Record<Attribute, number> {
  const s = channelScores(input)
  return Object.fromEntries(ATTRIBUTES.map((a) => [a.key, s[a.key]])) as Record<Attribute, number>
}

/** Bond (Walk Karma, 1–20 over 66 days): Karma's gift luck reads it. Not shown as a trait. */
export function computeBond(input: AttributesInput): number {
  return channelScores(input).bond
}

export interface TraitRating {
  /** The ability score, 8–20, from the last 66 days. */
  score: number
  /** Quests that fed it in the last 7 days, today included. */
  gained: number
  /** Every point ever earned. Never goes down; the XP card reads it to name the ability a quest fed. */
  lifetime: number
}

/** The Hero sheet: each ability's score, this week's feed and lifetime points. */
export function traitRatings(input: AttributesInput): Record<Attribute, TraitRating> {
  const all = channelPoints(input, '0000-01-01', input.today)
  const week = channelPoints(input, addDays(input.today, -(CHARACTER.ratingWeekDays - 1)), input.today)
  const score = computeAttributes(input)
  const out = {} as Record<Attribute, TraitRating>
  for (const a of ATTRIBUTES) {
    out[a.key] = { score: score[a.key], gained: Math.round(week[a.key]), lifetime: all[a.key] }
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
