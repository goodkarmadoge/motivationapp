import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  COMPANION,
  NO_GIFT,
  PET_RESPONSES,
  TRINKETS,
  cleanCompanionName,
  giftChance,
  guardedYesterday,
  heartBand,
  heartPoints,
  knowsTrick,
  nextTrick,
  petResponse,
  rollGift,
  runEnding,
  scoutQuest,
  wearsSunglasses,
  type HeartBand,
} from './companion'
import { addDays } from './game'
import type { Habit, HistoryRow } from '../types/game'

const TODAY = '2026-12-12'
const NONE = { reflections: 0, weeklyNotes: 0, hardDaysLogged: 0, unticks: 0 }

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
    domain: null,
    tags: [],
    optional: false,
    ...over,
  }
}

function run(habitId: string, end: string, n: number): HistoryRow[] {
  return Array.from({ length: n }, (_, i) => ({ habitId, date: addDays(end, -i), count: null }))
}

test('heart: a fresh companion is at band 1', () => {
  assert.equal(heartPoints(NONE), 0)
  assert.equal(heartBand(NONE), 1)
})

test('heart: weekly notes and hard days weigh double', () => {
  assert.equal(heartPoints({ reflections: 3, weeklyNotes: 2, hardDaysLogged: 1, unticks: 4 }), 3 + 4 + 2 + 4)
})

test('heart: bands start at 3, 10, 25 and 50 points', () => {
  const band = (reflections: number) => heartBand({ ...NONE, reflections })
  assert.deepEqual([2, 3, 9, 10, 24, 25, 49, 50, 500].map(band), [1, 2, 2, 3, 3, 4, 4, 5, 5])
})

test('heart: more acts never lower the band', () => {
  let last = 1
  for (let n = 0; n <= 80; n++) {
    const b = heartBand({ ...NONE, unticks: n })
    assert.ok(b >= last)
    last = b
  }
})

test('petting gives one of five responses, one per band, with no number', () => {
  const motions = new Set(Object.values(PET_RESPONSES).map((r) => r.motion))
  assert.equal(motions.size, 5)
  for (const band of [1, 2, 3, 4, 5] as HeartBand[]) {
    const r = petResponse(band, 'Karma')
    assert.ok(r.line.startsWith('Karma '))
    assert.doesNotMatch(r.line, /\d/)
  }
})

test('tricks: fetch at Bond 5, scout at 10, guard at 15', () => {
  assert.equal(knowsTrick(4, 'fetch'), false)
  assert.equal(knowsTrick(5, 'fetch'), true)
  assert.equal(knowsTrick(10, 'scout'), true)
  assert.equal(knowsTrick(14, 'guard'), false)
  assert.deepEqual(nextTrick(1), { key: 'fetch', name: 'Fetch', bond: 5 })
  assert.deepEqual(nextTrick(12), { key: 'guard', name: 'Guard', bond: 15 })
  assert.equal(nextTrick(20), null)
})

test('gift chance: none before fetch, rising with Bond to the max', () => {
  assert.equal(giftChance(4), 0)
  assert.equal(giftChance(5), COMPANION.giftChanceMin)
  assert.ok(Math.abs(giftChance(20) - COMPANION.giftChanceMax) < 1e-9)
  assert.ok(giftChance(12) > giftChance(8))
})

test('gift roll: needs a rested night and a roll under the chance', () => {
  const base = { bond: 20, owned: [], rand: [0, 0] as [number, number] }
  assert.equal(rollGift({ ...base, restedLastNight: false }), NO_GIFT)
  assert.equal(rollGift({ ...base, restedLastNight: true }), TRINKETS[0].key)
  assert.equal(rollGift({ ...base, restedLastNight: true, rand: [0.99, 0] }), NO_GIFT)
  assert.equal(rollGift({ ...base, bond: 4, restedLastNight: true }), NO_GIFT)
})

test('gift roll: never repeats a trinket, and stops when all are found', () => {
  const owned = TRINKETS.slice(0, -1).map((t) => t.key)
  const last = TRINKETS[TRINKETS.length - 1].key
  assert.equal(rollGift({ bond: 20, restedLastNight: true, owned, rand: [0, 0.9] }), last)
  const all = TRINKETS.map((t) => t.key)
  assert.equal(rollGift({ bond: 20, restedLastNight: true, owned: all, rand: [0, 0] }), NO_GIFT)
})

test('scout: first required quest tomorrow, morning before evening', () => {
  const habits = [
    habit('eve', { time_of_day: 'evening', sort_order: 0 }),
    habit('fan', { time_of_day: 'morning', sort_order: 0, optional: true }),
    habit('am2', { time_of_day: 'morning', sort_order: 2 }),
    habit('am1', { time_of_day: 'morning', sort_order: 1 }),
    habit('gone', { time_of_day: 'morning', sort_order: 0, archived_on: TODAY }),
  ]
  assert.equal(scoutQuest(habits, addDays(TODAY, 1))?.id, 'am1')
  assert.equal(scoutQuest([], addDays(TODAY, 1)), null)
})

test('guard: only when a freeze was used yesterday', () => {
  assert.equal(guardedYesterday([addDays(TODAY, -1)], TODAY), true)
  assert.equal(guardedYesterday([addDays(TODAY, -2)], TODAY), false)
})

test('sunglasses: the day a 7-day steps run lands and the day after', () => {
  assert.equal(runEnding(run('s', TODAY, 7), 's', TODAY), 7)
  assert.equal(wearsSunglasses(run('s', TODAY, 7), 's', TODAY), true)
  assert.equal(wearsSunglasses(run('s', addDays(TODAY, -1), 7), 's', TODAY), true)
  assert.equal(wearsSunglasses(run('s', addDays(TODAY, -2), 7), 's', TODAY), false)
  assert.equal(wearsSunglasses(run('s', TODAY, 6), 's', TODAY), false)
  assert.equal(wearsSunglasses(run('s', TODAY, 14), 's', TODAY), true)
  assert.equal(wearsSunglasses(run('s', TODAY, 7), null, TODAY), false)
})

test('companion name: trimmed, capped, never empty', () => {
  assert.equal(cleanCompanionName('  Karma   the  Brave '), 'Karma the Brave')
  assert.equal(cleanCompanionName('   '), 'Karma')
  assert.equal(cleanCompanionName('x'.repeat(40)).length, COMPANION.maxNameLength)
})
