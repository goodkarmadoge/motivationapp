// Trailcraft: the daily d20 roll, Sparks and perks. Pure like the other
// rule modules. The natural roll is random, so it is stored once (daily_state)
// and never re-rolled by code; everything else here is derived from it and
// from stored history. Numbers live in TRAILCRAFT.

import type { Domain, Habit, HistoryRow } from '../types/game'
import { addDays, isHabitActiveOn, requiredHabitsOn } from './game'
import { DOMAINS } from './character'
import { weekStartISO } from './habits'

export const TRAILCRAFT = {
  die: 20,
  /** Sparks held at most. */
  maxSparks: 4,
  /** Sparks a paid re-roll costs. */
  rerollCost: 1,
  /** Totals that pay out, and what. */
  smallBonusFrom: 10,
  smallBonusXp: 3,
  bigBonusFrom: 15,
  bigBonusXp: 5,
  criticalFrom: 20,
} as const

// ── Perks ───────────────────────────────────────────────────────────

export type PerkKey =
  | 'deep_pockets'
  | 'second_wind'
  | 'steady_hand'
  | 'pathfinder'
  | 'keen_nose'
  | 'long_memory'
  | 'pack_leader'

export interface Perk {
  key: PerkKey
  name: string
  cost: number
  effect: string
  /** False while the system it changes does not exist yet. */
  live: boolean
}

export const PERKS: Perk[] = [
  { key: 'deep_pockets', name: 'Deep Pockets', cost: 2, effect: 'Hold 3 streak freezes, not 2.', live: true },
  { key: 'steady_hand', name: 'Steady Hand', cost: 1, effect: 'One free re-roll a week.', live: true },
  { key: 'long_memory', name: 'Long Memory', cost: 3, effect: 'Two days to win back dropped XP.', live: true },
  { key: 'pack_leader', name: 'Pack Leader', cost: 3, effect: 'Karma finds gifts twice as often.', live: true },
  { key: 'second_wind', name: 'Second Wind', cost: 2, effect: 'A third short rest each day.', live: false },
  { key: 'pathfinder', name: 'Pathfinder', cost: 2, effect: 'Swap one quest a week.', live: false },
  { key: 'keen_nose', name: 'Keen Nose', cost: 1, effect: 'Karma hints when a secret is near.', live: false },
]

const PERK_KEYS = new Set<string>(PERKS.map((p) => p.key))

export function isPerkKey(key: string): key is PerkKey {
  return PERK_KEYS.has(key)
}

/** One point per level from level 2. */
export function perkPoints(level: number): number {
  return Math.max(0, level - 1)
}

export function perkCost(perks: readonly string[]): number {
  return PERKS.filter((p) => perks.includes(p.key)).reduce((s, p) => s + p.cost, 0)
}

/**
 * Cleans a requested perk set: known, live perks only, no repeats, and
 * within the points the level gives. Returns null if it does not fit.
 */
export function validPerks(requested: readonly string[], level: number): PerkKey[] | null {
  const keys = [...new Set(requested)].filter(isPerkKey)
  if (keys.length !== new Set(requested).size) return null
  if (keys.some((k) => !PERKS.find((p) => p.key === k)?.live)) return null
  return perkCost(keys) <= perkPoints(level) ? keys : null
}

/** Rule numbers that perks change, for lib/game and lib/companion. */
export function perkEffects(perks: readonly string[]) {
  return {
    maxFreezes: perks.includes('deep_pockets') ? 3 : 2,
    recoverDays: perks.includes('long_memory') ? 2 : 1,
    giftChanceMultiplier: perks.includes('pack_leader') ? 2 : 1,
    freeRerollsPerWeek: perks.includes('steady_hand') ? 1 : 0,
  }
}

/** A respec is free once per season: allowed if the last one was before this season began. */
export function canRespec(lastRespecOn: string | null, seasonStart: string): boolean {
  return lastRespecOn === null || lastRespecOn < seasonStart
}

// ── Sparks ──────────────────────────────────────────────────────────

const WALK_KEY = 'habit_walk_karma'

export interface SparkInput {
  habits: Habit[]
  completions: HistoryRow[]
  swornFoes: string[]
  homeGrounds: Domain[]
  /** log_date → Sparks spent that day. */
  spent: Record<string, number>
  today: string
}

/** Home Ground domains whose every required quest was done on `date`. */
export function homeGroundSets(habits: Habit[], doneIds: Set<string>, homeGrounds: Domain[], date: string): Domain[] {
  return homeGrounds.filter((d) => {
    const set = requiredHabitsOn(habits, date).filter((h) => h.domain === d)
    return set.length > 0 && set.every((h) => doneIds.has(h.id))
  })
}

/** Sparks earned on one day: a Sworn Foe quest, each full Home Ground set, the walk. */
export function sparksEarnedOn(input: Omit<SparkInput, 'spent' | 'today'>, date: string, doneIds: Set<string>): number {
  const { habits, swornFoes, homeGrounds } = input
  const done = habits.filter((h) => doneIds.has(h.id) && isHabitActiveOn(h, date))
  let n = 0
  if (swornFoes.length > 0 && done.some((h) => (h.tags ?? []).some((t) => swornFoes.includes(t)))) n += 1
  n += homeGroundSets(habits, doneIds, homeGrounds, date).length
  if (done.some((h) => h.legacy_key === WALK_KEY)) n += 1
  return n
}

/** Sparks held at the end of `today`: earned day by day, capped, minus what was spent. */
export function sparksHeld(input: SparkInput): number {
  const byDate = new Map<string, Set<string>>()
  for (const c of input.completions) {
    if (c.date > input.today) continue
    if (!byDate.has(c.date)) byDate.set(c.date, new Set())
    byDate.get(c.date)!.add(c.habitId)
  }
  const dates = new Set([...byDate.keys(), ...Object.keys(input.spent).filter((d) => d <= input.today)])
  let held = 0
  for (const date of [...dates].sort()) {
    held = Math.max(0, held - (input.spent[date] ?? 0))
    held = Math.min(TRAILCRAFT.maxSparks, held + sparksEarnedOn(input, date, byDate.get(date) ?? new Set()))
  }
  return held
}

// ── The daily roll ──────────────────────────────────────────────────

export interface RollModifier {
  label: string
  value: number
}

/** Modifiers fixed at roll time: +1 per Home Ground set done yesterday, +1 if yesterday counted. */
export function rollModifiers(input: {
  habits: Habit[]
  homeGrounds: Domain[]
  yesterdayDone: Set<string>
  yesterdayCounted: boolean
  today: string
}): RollModifier[] {
  const yesterday = addDays(input.today, -1)
  const mods: RollModifier[] = homeGroundSets(input.habits, input.yesterdayDone, input.homeGrounds, yesterday).map(
    (d) => ({ label: `${DOMAINS[d].label} set`, value: 1 })
  )
  if (input.yesterdayCounted) mods.push({ label: 'Rested', value: 1 })
  return mods
}

export type RollResult = 'map' | 'nothing' | 'small' | 'big' | 'critical'

export interface RollOutcome {
  natural: number
  total: number
  result: RollResult
  /** The quest that pays out today, if any. */
  questId: string | null
}

export function rollResult(natural: number, total: number): RollResult {
  if (natural === 1) return 'map'
  if (natural === TRAILCRAFT.die || total >= TRAILCRAFT.criticalFrom) return 'critical'
  if (total >= TRAILCRAFT.bigBonusFrom) return 'big'
  if (total >= TRAILCRAFT.smallBonusFrom) return 'small'
  return 'nothing'
}

/** A stable pick from a string seed (FNV-1a), so the chosen quest never moves. */
export function seededPick<T>(items: T[], seed: string): T | null {
  if (items.length === 0) return null
  let h = 0x811c9dc5
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 0x01000193) >>> 0
  return items[h % items.length]
}

/**
 * The day's outcome from the stored natural roll and modifier. The quest is
 * picked from the day's required quests, seeded by the date and the re-roll
 * count, so it is the same on every device and after every reload.
 */
export function rollOutcome(input: {
  natural: number
  modifier: number
  rerolls: number
  habits: Habit[]
  date: string
}): RollOutcome {
  const total = input.natural + input.modifier
  const result = rollResult(input.natural, total)
  const pays = result === 'small' || result === 'big' || result === 'critical'
  const ids = requiredHabitsOn(input.habits, input.date)
    .map((h) => h.id)
    .sort()
  const questId = pays ? seededPick(ids, `${input.date}:${input.natural}:${input.rerolls}`) : null
  return { natural: input.natural, total, result, questId }
}

/** Bonus XP the roll adds to `habit` today. A critical doubles the quest's own XP. */
export function rollBonusXp(outcome: RollOutcome | null, habit: Pick<Habit, 'id' | 'xp_value'>): number {
  if (!outcome || outcome.questId !== habit.id) return 0
  if (outcome.result === 'critical') return habit.xp_value
  if (outcome.result === 'big') return TRAILCRAFT.bigBonusXp
  if (outcome.result === 'small') return TRAILCRAFT.smallBonusXp
  return 0
}

/** Free re-rolls left this week (Steady Hand). `usedOn` lists days a free re-roll was used. */
export function freeRerollsLeft(perks: readonly string[], usedOn: string[], today: string): number {
  const week = weekStartISO(today)
  const used = usedOn.filter((d) => d >= week && d <= today).length
  return Math.max(0, perkEffects(perks).freeRerollsPerWeek - used)
}
