import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  DEEDS_RULES,
  TRIALS,
  availableTrials,
  dayXpLines,
  computeDeeds,
  deedsEarnedBetween,
  longestRun,
  seasonRecap,
  trialFor,
  trophyXpByDay,
  type DeedInput,
} from './deeds'
import { RULES, addDays, computeGameState } from './game'
import type { Habit, HistoryRow, SummaryMap } from '../types/game'

const MON = '2026-03-02' // a Monday

function habit(id: string, over: Partial<Habit> = {}): Habit {
  return {
    id,
    legacy_key: null,
    name: id,
    icon_key: null,
    time_of_day: 'morning',
    type: 'yes-no',
    xp_value: 10,
    sort_order: 0,
    active_from: '2026-01-01',
    archived_on: null,
    ...over,
  }
}

const GYM = habit('gym', { legacy_key: 'habit_gym', domain: 'court' })
const COFFEE = habit('coffee', { legacy_key: 'habit_brew_coffee', domain: 'hearth' })
const COOK = habit('cook', { legacy_key: 'habit_cook_meal', domain: 'hearth', type: 'count' })

function days(from: string, n: number): string[] {
  return Array.from({ length: n }, (_, i) => addDays(from, i))
}

test('trials need their quests, and the week picks the same trial every time', () => {
  const keys = availableTrials([COFFEE]).map((t) => t.key)
  assert.ok(!keys.includes('iron_week'))
  assert.ok(keys.includes('hearth_week'))
  assert.equal(availableTrials([GYM, COFFEE, COOK]).length, TRIALS.length - 3)
  const input = { habits: [GYM, COFFEE], completions: [], summaries: {}, today: addDays(MON, 3) }
  assert.equal(trialFor(input)?.key, trialFor({ ...input, today: addDays(MON, 6) })?.key)
  assert.equal(trialFor(input)?.weekStart, MON)
  assert.equal(trialFor({ habits: [], completions: [], summaries: {}, today: MON }), null)
  assert.ok(!availableTrials([GYM]).some((t) => t.key === 'hearth_week'))
})

test('trial progress counts this week only, and count quests add their count', () => {
  const completions: HistoryRow[] = [
    { habitId: 'cook', date: addDays(MON, -1), count: 3 }, // last week
    { habitId: 'cook', date: MON, count: 2 },
    { habitId: 'cook', date: addDays(MON, 1), count: 3 },
    { habitId: 'cook', date: addDays(MON, 2), count: 1 },
  ]
  const kitchen = TRIALS.find((t) => t.key === 'kitchen_week')!
  const input = { habits: [COOK], completions, summaries: {}, weekStart: MON, today: addDays(MON, 2) }
  assert.equal(kitchen.measure(input), 6)
  assert.equal(kitchen.measure({ ...input, today: addDays(MON, 1) }), 5)
})

test('Seven Fires counts days that met half the bar', () => {
  const summaries: SummaryMap = Object.fromEntries(days(MON, 7).map((d, i) => [d, { done: i === 3 ? 0 : 1, baseXp: 10 }]))
  const seven = TRIALS.find((t) => t.key === 'seven_for_seven')!
  assert.equal(seven.measure({ habits: [COFFEE, GYM], completions: [], summaries, weekStart: MON, today: addDays(MON, 6) }), 6)
})

function deedInput(over: Partial<DeedInput> = {}): DeedInput {
  return { habits: [COFFEE, GYM], completions: [], countedDays: [], programsCompleted: [], trophies: [], oneOffs: {}, ...over }
}

test('tiered deeds record the day each tier was reached', () => {
  const counted = days(MON, 10)
  const deeds = computeDeeds(deedInput({ countedDays: counted }))
  const way = deeds.find((d) => d.key === 'wayfarer')!
  assert.equal(way.tier, 1)
  assert.deepEqual(way.earnedOn, [addDays(MON, 6)])
  assert.equal(way.next, 30)
  const unbroken = deeds.find((d) => d.key === 'unbroken')!
  assert.equal(unbroken.value, 10)
  assert.deepEqual(unbroken.earnedOn, [addDays(MON, 6)])
})

test('a broken run starts again for Unbroken but not for Wayfarer', () => {
  const counted = [...days(MON, 5), ...days(addDays(MON, 6), 5)]
  const deeds = computeDeeds(deedInput({ countedDays: counted }))
  assert.equal(deeds.find((d) => d.key === 'unbroken')!.tier, 0)
  assert.equal(deeds.find((d) => d.key === 'wayfarer')!.tier, 1)
  assert.equal(longestRun(counted, MON, addDays(MON, 20)), 5)
})

test('Hearthkeeper counts Hearth quests; one-off deeds come from unlocks', () => {
  const completions = days(MON, 25).map((d) => ({ habitId: 'coffee', date: d, count: null }))
  const deeds = computeDeeds(deedInput({ completions, oneOffs: { 'deed:ate-the-map': MON } }))
  assert.equal(deeds.find((d) => d.key === 'hearthkeeper')!.tier, 1)
  const map = deeds.find((d) => d.key === 'deed:ate-the-map')!
  assert.equal(map.tier, 1)
  assert.deepEqual(deedsEarnedBetween(deeds, MON, MON).map((d) => d.key), ['deed:ate-the-map'])
})

test('Trophy XP counts on the day it was claimed and adds to season XP', () => {
  const summaries: SummaryMap = { [MON]: { done: 1, baseXp: 10 } }
  const trophies = [{ weekStart: MON, trial: 'iron_week', on: addDays(MON, 4), xp: DEEDS_RULES.trophyXp }]
  const base = computeGameState({ habits: [GYM], summaries, programs: [], today: addDays(MON, 5), seasonStart: MON })
  const withTrophy = computeGameState({ habits: [GYM], summaries, programs: [], today: addDays(MON, 5), seasonStart: MON, extraXp: trophyXpByDay(trophies) })
  assert.equal(withTrophy.totalXp - base.totalXp, DEEDS_RULES.trophyXp)
  assert.equal(withTrophy.seasonXp - base.seasonXp, DEEDS_RULES.trophyXp)
  assert.deepEqual(base.countedDays, [MON])
})

test('season recap: days hit, best streak, top quest, attributes, deeds', () => {
  const season = { number: 1, start: MON, end: addDays(MON, 65) }
  const completions = [
    ...days(MON, 8).map((d) => ({ habitId: 'gym', date: d, count: null })),
    ...days(MON, 3).map((d) => ({ habitId: 'coffee', date: d, count: null })),
    { habitId: 'gym', date: addDays(MON, 70), count: null }, // next season
  ]
  const countedDays = [...days(MON, 8), addDays(MON, 70)]
  const input = deedInput({ completions, countedDays })
  const recap = seasonRecap({ ...input, season, deeds: computeDeeds(input) })
  assert.equal(recap.daysHit, 8)
  assert.equal(recap.bestStreak, 8)
  assert.equal(recap.topMastery?.habitId, 'gym')
  assert.equal(recap.topMastery?.total, 8)
  assert.equal(recap.attributes[0].key, 'strength')
  assert.deepEqual(recap.deeds.map((d) => d.key).sort(), ['unbroken', 'wayfarer'])
})

test('day XP lines itemise quests, bonuses, the roll and the streak', () => {
  const lines = dayXpLines({
    quests: [
      { habit: { xp_value: 10, type: 'yes-no' }, count: null, bonus: [{ label: 'Home Ground', xp: 1 }], rollXp: 5 },
      { habit: { xp_value: 10, type: 'yes-no' }, count: null, bonus: [{ label: 'Home Ground', xp: 1 }], rollXp: 0 },
    ],
    counts: true,
    streak: 7,
    perfect: false,
    trophyXp: 0,
  })
  const get = (l: string) => lines.find((x) => x.label === l)?.xp
  assert.equal(get('Quests'), 20)
  assert.equal(get('Home Ground'), 2)
  assert.equal(get('Trail roll'), 5)
  assert.equal(get('Streak'), 7 * RULES.streakXpPerDay)
  assert.equal(get('Milestone'), RULES.milestones[7])
  assert.equal(get('Perfect day'), undefined)
  assert.equal(lines[0].label, 'Milestone')
})
