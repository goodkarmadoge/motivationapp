// Companion rules: Karma's hidden Heart, pet responses, Bond tricks,
// gifts and ambient lines. Pure functions, no I/O.
//
// Heart is derived from countable acts that are not quests and never falls.
// Only a coarse band (1–5) ever leaves the server; the raw count does not.
// Gift outcomes are random, so they are rolled once and stored.

import { activeHabitsOn, addDays } from './game'
import type { Habit, HistoryRow } from '../types/game'

export const COMPANION = {
  defaultName: 'Karma',
  maxNameLength: 20,
  /** Heart points at which bands 2, 3, 4 and 5 begin. */
  heartBands: [3, 10, 25, 50],
  /** Bond needed for each trick. */
  tricks: { fetch: 5, scout: 10, guard: 15 },
  /** Gift chance at the fetch threshold, rising to the max at Bond 20. */
  giftChanceMin: 0.1,
  giftChanceMax: 0.35,
  /** Hit 10K Steps this many days in a row and Karma wears sunglasses. */
  sunglassesRun: 7,
  /** Scout shows tomorrow's first quest from this local hour. */
  scoutHour: 18,
} as const

// ── Heart ───────────────────────────────────────────────────────

/** Acts that raise Heart. All are lifetime counts, so Heart never falls. */
export interface HeartActs {
  /** Days with an evening reflection written. */
  reflections: number
  /** Weeks with a weekly recap note written. */
  weeklyNotes: number
  /** Days the pillars were logged although the day was a bad one. */
  hardDaysLogged: number
  /** Quests un-ticked: an honest correction. */
  unticks: number
}

export type HeartBand = 1 | 2 | 3 | 4 | 5

/** A logged day whose pillars sum to this or less was a bad one (avg ≤ 2.4). */
export const HARD_DAY_MAX_SCORE = 12

export function heartPoints(acts: HeartActs): number {
  return acts.reflections + acts.weeklyNotes * 2 + acts.hardDaysLogged * 2 + acts.unticks
}

export function heartBand(acts: HeartActs): HeartBand {
  const points = heartPoints(acts)
  let band = 1
  for (const min of COMPANION.heartBands) if (points >= min) band += 1
  return band as HeartBand
}

// ── Petting ─────────────────────────────────────────────────────

export type PetMotion = 'sniff' | 'wag' | 'lean' | 'wiggle' | 'flop'

/** The only readout of Heart: one response per band, never a number. */
export const PET_RESPONSES: Record<HeartBand, { motion: PetMotion; line: string }> = {
  1: { motion: 'sniff', line: 'sniffs your hand, polite.' },
  2: { motion: 'wag', line: 'gives a slow tail wag.' },
  3: { motion: 'lean', line: 'leans into your leg.' },
  4: { motion: 'wiggle', line: 'wiggles, tail going.' },
  5: { motion: 'flop', line: 'flops over. Belly up.' },
}

export function petResponse(band: HeartBand, name: string): { motion: PetMotion; line: string } {
  const r = PET_RESPONSES[band]
  return { motion: r.motion, line: `${name} ${r.line}` }
}

// ── Bond tricks ─────────────────────────────────────────────────

export type Trick = keyof typeof COMPANION.tricks

export const TRICKS: { key: Trick; name: string; blurb: string }[] = [
  { key: 'fetch', name: 'Fetch', blurb: 'Sometimes brings a gift by morning.' },
  { key: 'scout', name: 'Scout', blurb: "Sniffs out tomorrow's first quest in the evening." },
  { key: 'guard', name: 'Guard', blurb: 'Stands guard when a freeze saves your streak.' },
]

export function knowsTrick(bond: number, trick: Trick): boolean {
  return bond >= COMPANION.tricks[trick]
}

/** The next trick to learn and the Bond it needs, or null when all are known. */
export function nextTrick(bond: number): { key: Trick; name: string; bond: number } | null {
  for (const t of TRICKS) {
    if (!knowsTrick(bond, t.key)) return { key: t.key, name: t.name, bond: COMPANION.tricks[t.key] }
  }
  return null
}

/** Scout: tomorrow's first required quest, by time of day then sort order. */
export function scoutQuest(habits: Habit[], tomorrow: string): Habit | null {
  const order = { morning: 0, afternoon: 1, evening: 2 } as const
  const list = activeHabitsOn(habits, tomorrow)
    .filter((h) => !h.optional)
    .sort((a, b) => order[a.time_of_day] - order[b.time_of_day] || a.sort_order - b.sort_order)
  return list[0] ?? null
}

/** Guard: a freeze kept the streak alive yesterday. */
export function guardedYesterday(frozenDays: string[], today: string): boolean {
  return frozenDays.includes(addDays(today, -1))
}

// ── Gifts ───────────────────────────────────────────────────────

export interface Trinket {
  key: string
  name: string
  flavour: string
}

/** Flavour-only finds. Written for this app. */
export const TRINKETS: Trinket[] = [
  { key: 'pinecone', name: 'A perfect pinecone', flavour: 'Carried a long way, set down with care.' },
  { key: 'red-leaf', name: 'One red leaf', flavour: 'The first of the season. She knew.' },
  { key: 'old-tag', name: 'A brass tag', flavour: 'The name on it has worn away. It still jingles.' },
  { key: 'river-stone', name: 'A river stone', flavour: 'Smooth on one side, warm on the other.' },
  { key: 'feather', name: 'A grey feather', flavour: 'Found where the trail forks. Take the left one.' },
  { key: 'bottle-cap', name: 'A bottle cap', flavour: 'Treasure is a matter of opinion.' },
  { key: 'map-scrap', name: 'A scrap of map', flavour: 'Most of it is chewed. The part that matters is not.' },
  { key: 'tennis-ball', name: 'Half a tennis ball', flavour: 'She will want it back.' },
  { key: 'acorn', name: 'An acorn', flavour: 'Something large starts here.' },
  { key: 'sock', name: 'One sock', flavour: 'You will not find the other. Do not ask.' },
]

/** No gift today. Stored so the roll is never repeated. */
export const NO_GIFT = 'none'

export function giftChance(bond: number): number {
  if (!knowsTrick(bond, 'fetch')) return 0
  const span = 20 - COMPANION.tricks.fetch
  const t = Math.min(1, Math.max(0, (bond - COMPANION.tricks.fetch) / span))
  return COMPANION.giftChanceMin + t * (COMPANION.giftChanceMax - COMPANION.giftChanceMin)
}

interface GiftRollInput {
  bond: number
  /** Yesterday counted: stands in for the evening rest until rests exist. */
  restedLastNight: boolean
  /** Trinket keys already found. */
  owned: string[]
  /** Two random numbers in [0, 1): one for the chance, one for the pick. */
  rand: [number, number]
  /** Pack Leader doubles the chance. */
  chanceMultiplier?: number
}

/** A trinket key or NO_GIFT. Never repeats a trinket already found. */
export function rollGift({ bond, restedLastNight, owned, rand, chanceMultiplier = 1 }: GiftRollInput): string {
  if (!restedLastNight || rand[0] >= Math.min(1, giftChance(bond) * chanceMultiplier)) return NO_GIFT
  const left = TRINKETS.filter((t) => !owned.includes(t.key))
  if (left.length === 0) return NO_GIFT
  return left[Math.floor(rand[1] * left.length)].key
}

export function trinketFor(key: string | null | undefined): Trinket | null {
  return TRINKETS.find((t) => t.key === key) ?? null
}

// ── Sunglasses ──────────────────────────────────────────────────

/** Days in a row a habit was done, ending on `end`. */
export function runEnding(rows: HistoryRow[], habitId: string, end: string): number {
  const days = new Set(rows.filter((r) => r.habitId === habitId).map((r) => r.date))
  let n = 0
  for (let d = end; days.has(d); d = addDays(d, -1)) n += 1
  return n
}

/**
 * Sunglasses for a day: on the day a 7-day run of 10K Steps lands, and the
 * day after. Every further 7 days earns them again.
 */
export function wearsSunglasses(rows: HistoryRow[], stepsHabitId: string | null, today: string): boolean {
  if (!stepsHabitId) return false
  const hit = (n: number) => n > 0 && n % COMPANION.sunglassesRun === 0
  return hit(runEnding(rows, stepsHabitId, today)) || hit(runEnding(rows, stepsHabitId, addDays(today, -1)))
}

// ── Names and ambient lines ─────────────────────────────────────

export function cleanCompanionName(raw: string): string {
  const name = raw.replace(/\s+/g, ' ').trim().slice(0, COMPANION.maxNameLength)
  return name || COMPANION.defaultName
}

/** One-liners after a Heart act. Shown once, then gone. */
export const AMBIENT = {
  reflection: 'Something settles.',
  weeklyNote: 'The trail feels shorter.',
  hardDay: 'You showed up anyway. She noticed.',
  untick: 'Lighter now.',
} as const

export type AmbientKey = keyof typeof AMBIENT
