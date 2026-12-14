import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  PERKS,
  TRAILCRAFT,
  canRespec,
  freeRerollsLeft,
  perkEffects,
  perkPoints,
  rollBonusXp,
  rollModifiers,
  rollOutcome,
  rollResult,
  sparksHeld,
  validPerks,
} from './trailcraft'
import { RULES, addDays, computeGameState } from './game'
import { rollGift } from './companion'
import type { Habit, HistoryRow, Program, SummaryMap } from '../types/game'

const START = '2026-03-02' // a Monday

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

const HABITS = [
  habit('coffee', { domain: 'hearth' }),
  habit('cook', { domain: 'hearth' }),
  habit('walk', { domain: 'trail', legacy_key: 'habit_walk_karma' }),
  habit('focus', { domain: 'desk', tags: ['doomscroll'] }),
]

const done = (date: string, ...ids: string[]): HistoryRow[] => ids.map((habitId) => ({ habitId, date, count: null }))

test('roll results by total; natural 1 and 20 override modifiers', () => {
  assert.equal(rollResult(1, 5), 'map')
  assert.equal(rollResult(9, 9), 'nothing')
  assert.equal(rollResult(9, 10), 'small')
  assert.equal(rollResult(14, 15), 'big')
  assert.equal(rollResult(18, 20), 'critical')
  assert.equal(rollResult(20, 20), 'critical')
})

test('the roll picks one required quest, the same one every time', () => {
  const a = rollOutcome({ natural: 12, modifier: 0, rerolls: 0, habits: HABITS, date: START })
  const b = rollOutcome({ natural: 12, modifier: 0, rerolls: 0, habits: HABITS, date: START })
  assert.equal(a.result, 'small')
  assert.ok(a.questId && HABITS.some((h) => h.id === a.questId))
  assert.equal(a.questId, b.questId)
  assert.equal(rollOutcome({ natural: 5, modifier: 0, rerolls: 0, habits: HABITS, date: START }).questId, null)
})

test('roll bonus XP: +3, +5, or the quest doubled on a critical', () => {
  const h = HABITS[0]
  const o = (result: 'small' | 'big' | 'critical') => ({ natural: 0, total: 0, result, questId: h.id })
  assert.equal(rollBonusXp(o('small'), h), TRAILCRAFT.smallBonusXp)
  assert.equal(rollBonusXp(o('big'), h), TRAILCRAFT.bigBonusXp)
  assert.equal(rollBonusXp(o('critical'), h), h.xp_value)
  assert.equal(rollBonusXp(o('big'), HABITS[1]), 0)
  assert.equal(rollBonusXp(null, h), 0)
})

test('roll modifiers: +1 per Home Ground set yesterday, +1 if rested', () => {
  const mods = rollModifiers({
    habits: HABITS,
    homeGrounds: ['hearth'],
    yesterdayDone: new Set(['coffee', 'cook']),
    yesterdayCounted: true,
    today: START,
  })
  assert.deepEqual(mods, [
    { label: 'Kitchen set', value: 1 },
    { label: 'Rested', value: 1 },
  ])
  const half = rollModifiers({ habits: HABITS, homeGrounds: ['hearth'], yesterdayDone: new Set(['coffee']), yesterdayCounted: false, today: START })
  assert.deepEqual(half, [])
})

test('sparks: earned for a foe quest, a Home Ground set and the walk; capped at 4; spent', () => {
  const base = { habits: HABITS, swornFoes: ['doomscroll'], homeGrounds: ['hearth' as const] }
  // Day 1: foe + set + walk = 3. Day 2: foe + set + walk = 3 → capped at 4.
  const completions = [
    ...done(START, 'coffee', 'cook', 'walk', 'focus'),
    ...done(addDays(START, 1), 'coffee', 'cook', 'walk', 'focus'),
  ]
  assert.equal(sparksHeld({ ...base, completions, spent: {}, today: START }), 3)
  assert.equal(sparksHeld({ ...base, completions, spent: {}, today: addDays(START, 1) }), TRAILCRAFT.maxSparks)
  assert.equal(sparksHeld({ ...base, completions, spent: { [addDays(START, 2)]: 1 }, today: addDays(START, 2) }), 3)
  // No Sworn Foe named: the tagged quest earns nothing.
  assert.equal(sparksHeld({ ...base, swornFoes: [], completions: done(START, 'focus'), spent: {}, today: START }), 0)
})

test('perks: one point per level from 2; only live perks within points', () => {
  assert.equal(perkPoints(1), 0)
  assert.equal(perkPoints(4), 3)
  assert.deepEqual(validPerks(['steady_hand', 'deep_pockets'], 4), ['steady_hand', 'deep_pockets'])
  assert.equal(validPerks(['long_memory', 'steady_hand'], 4), null) // 4 points needed, 3 held
  assert.equal(validPerks(['pathfinder'], 10), null) // not live yet
  assert.equal(validPerks(['nonsense'], 10), null)
  assert.ok(PERKS.every((p) => p.cost >= 1))
})

test('a perk changes a cap: Deep Pockets holds 3 freezes', () => {
  const habits = [habit('a', { active_from: START })]
  const summaries: SummaryMap = {}
  for (let i = 0; i < 21; i++) summaries[addDays(START, i)] = { done: 1, baseXp: 10 }
  const programs: Program[] = []
  const today = addDays(START, 20)
  const plain = computeGameState({ habits, summaries, programs, today })
  const deep = computeGameState({ habits, summaries, programs, today, tuning: { maxFreezes: perkEffects(['deep_pockets']).maxFreezes } })
  assert.equal(plain.freezes, 2)
  assert.equal(deep.freezes, 3)
})

test('Long Memory: a drop can be won back two days later', () => {
  const habits = [habit('a', { active_from: START })]
  const summaries: SummaryMap = {
    [START]: { done: 1, baseXp: 10 },
    [addDays(START, 1)]: { done: 1, baseXp: 10 },
    // day 3 and day 4 missed; day 5 hit
    [addDays(START, 4)]: { done: 1, baseXp: 10 },
  }
  const program: Program = {
    id: 'p', name: 'Run', start_date: START, length_days: 66, hard_mode: true, mode: 'hard', status: 'active', ended_on: null,
  }
  const today = addDays(START, 4)
  const short = computeGameState({ habits, summaries, programs: [program], today })
  const long = computeGameState({ habits, summaries, programs: [program], today, tuning: { recoverDays: perkEffects(['long_memory']).recoverDays } })
  // With two days, day 3's drop is still open on day 5 and comes back too.
  assert.equal(long.totalXp - short.totalXp, RULES.hardDropXp)
})

test('Pack Leader doubles the gift chance', () => {
  // Bond 20: chance is the maximum; a draw just above it misses without the perk.
  const args = { bond: 20, restedLastNight: true, owned: [], rand: [0.5, 0] as [number, number] }
  assert.equal(rollGift(args), 'none')
  assert.notEqual(rollGift({ ...args, chanceMultiplier: 2 }), 'none')
})

test('Steady Hand: one free re-roll a week; respec once a season', () => {
  assert.equal(freeRerollsLeft([], [], START), 0)
  assert.equal(freeRerollsLeft(['steady_hand'], [], START), 1)
  assert.equal(freeRerollsLeft(['steady_hand'], [addDays(START, 1)], addDays(START, 3)), 0)
  assert.equal(freeRerollsLeft(['steady_hand'], [addDays(START, 1)], addDays(START, 7)), 1) // next week
  assert.equal(canRespec(null, START), true)
  assert.equal(canRespec(addDays(START, -1), START), true)
  assert.equal(canRespec(START, START), false)
})
