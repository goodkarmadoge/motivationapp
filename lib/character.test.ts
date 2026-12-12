import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  CHARACTER,
  attributeScore,
  bonusXp,
  computeAttributes,
  computeBond,
  traitRatings,
  habitStreak,
  ATTRIBUTES,
  homeGroundsForLevel,
  karmaMood,
  lifetimeTotals,
  masteryLevel,
  masteryToNext,
  questBonus,
  rankFor,
  seasonFor,
  slotsForLevel,
  type CompletionRow,
} from './character'
import { addDays, computeGameState, questXp } from './game'
import type { Habit } from '../types/game'

const TODAY = '2026-12-12'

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

/** One done row per day for the last `n` days, today included. */
function daily(habitId: string, n: number, count: number | null = null): CompletionRow[] {
  return Array.from({ length: n }, (_, i) => ({ habitId, date: addDays(TODAY, -i), count }))
}

test('a fresh character has every attribute at 1', () => {
  const a = computeAttributes({ habits: [], completions: [], weekly: [], reflectionDays: [], today: TODAY })
  assert.deepEqual(Object.values(a), [1, 1, 1, 1, 1])
})

test('attribute score: 1 + round(19 × points / target), clamped', () => {
  assert.equal(attributeScore(0, 46.2), 1)
  assert.equal(attributeScore(46.2, 46.2), 20)
  assert.equal(attributeScore(23.1, 46.2), 11) // 1 + round(9.5) = 11
  assert.equal(attributeScore(500, 46.2), 20)
  assert.equal(attributeScore(5, 0), 1)
})

test('one Desk quest done on 70% of 66 days reaches Focus 20', () => {
  const desk = habit('desk', { domain: 'desk' })
  // target = 66 × 0.7 = 46.2 → 47 days clears it
  const a = computeAttributes({ habits: [desk], completions: daily('desk', 47), weekly: [], reflectionDays: [], today: TODAY })
  assert.equal(a.focus, 20)
  // 23 days: 1 + round(19 × 23 / 46.2) = 1 + round(9.459) = 10
  const b = computeAttributes({ habits: [desk], completions: daily('desk', 23), weekly: [], reflectionDays: [], today: TODAY })
  assert.equal(b.focus, 10)
})

test('completions older than 66 days fade out', () => {
  const desk = habit('desk', { domain: 'desk' })
  const old = Array.from({ length: 30 }, (_, i) => ({ habitId: 'desk', date: addDays(TODAY, -70 - i), count: null }))
  const a = computeAttributes({ habits: [desk], completions: old, weekly: [], reflectionDays: [], today: TODAY })
  assert.equal(a.focus, 1)
})

test('a habit started 20 days ago is judged on those 20 days', () => {
  const desk = habit('desk', { domain: 'desk', active_from: addDays(TODAY, -19) })
  // target = 20 × 0.7 = 14; 14 done → 20
  const a = computeAttributes({ habits: [desk], completions: daily('desk', 14), weekly: [], reflectionDays: [], today: TODAY })
  assert.equal(a.focus, 20)
})

test('a habit younger than 14 days is judged on 14', () => {
  const desk = habit('desk', { domain: 'desk', active_from: addDays(TODAY, -9) })
  // target = 14 × 0.7 = 9.8; 10 done → 20, 5 done → 1 + round(9.69) = 11
  const all = computeAttributes({ habits: [desk], completions: daily('desk', 10), weekly: [], reflectionDays: [], today: TODAY })
  const half = computeAttributes({ habits: [desk], completions: daily('desk', 5), weekly: [], reflectionDays: [], today: TODAY })
  assert.equal(all.focus, 20)
  assert.equal(half.focus, 11)
})

test('cooking counts weigh more toward Discipline, capped at 3', () => {
  const cook = habit('cook', { domain: 'hearth', type: 'count' })
  // 10 days × count 3 = 30 points of 46.2 → 1 + round(12.34) = 13
  const a = computeAttributes({ habits: [cook], completions: daily('cook', 10, 3), weekly: [], reflectionDays: [], today: TODAY })
  assert.equal(a.discipline, 13)
  const b = computeAttributes({ habits: [cook], completions: daily('cook', 10, 9), weekly: [], reflectionDays: [], today: TODAY })
  assert.equal(b.discipline, 13)
})

test('Walk Karma feeds both Strength and Bond', () => {
  const walk = habit('walk', { domain: 'trail', legacy_key: 'habit_walk_karma' })
  const a = computeAttributes({ habits: [walk], completions: daily('walk', 47), weekly: [], reflectionDays: [], today: TODAY })
  assert.equal(computeBond({ habits: [walk], completions: daily('walk', 47), weekly: [], reflectionDays: [], today: TODAY }), 20)
  // Strength's target also carries the weekly cardio/gym flags:
  // 46.2 + 2 × (10 weeks × 0.7 × 3) = 46.2 + 42 = 88.2; 47 / 88.2 → 1 + round(10.12) = 11
  assert.equal(a.strength, 11)
})

test('game days followed feed Confidence at the Devotion pace (2–3 a week)', () => {
  const dev = habit('dev', { domain: 'devotion', optional: true })
  // target = 66 × 0.35 = 23.1, plus Confidence's social flags (42) = 65.1; 24 days → 1 + round(7.0) = 8
  const a = computeAttributes({ habits: [dev], completions: daily('dev', 24), weekly: [], reflectionDays: [], today: TODAY })
  assert.equal(a.confidence, 8)
})

test('weekly recap flags feed Confidence; reflections feed Wisdom', () => {
  const weekly = Array.from({ length: 4 }, (_, i) => ({
    week_start: addDays(TODAY, -7 * i - 1),
    had_social_event: true,
    did_pickleball_cardio: null,
    planned_hosted_event: i === 0,
    gym_4_plus_times: false,
  }))
  const reflections = Array.from({ length: 23 }, (_, i) => addDays(TODAY, -i))
  const a = computeAttributes({ habits: [], completions: [], weekly, reflectionDays: reflections, today: TODAY })
  // Confidence: (4 + 1) × 3 = 15 of 42 → 1 + round(6.79) = 8
  assert.equal(a.confidence, 8)
  // Wisdom: 23 of 46.2 → 10
  assert.equal(a.wisdom, 10)
})

test('mastery levels follow 1, 7, 21, 45, 66, 150, 365', () => {
  assert.equal(masteryLevel(0), 0)
  assert.equal(masteryLevel(1), 1)
  assert.equal(masteryLevel(20), 2)
  assert.equal(masteryLevel(66), 5)
  assert.equal(masteryLevel(400), 7)
  assert.equal(masteryToNext(20), 1)
  assert.equal(masteryToNext(365), null)
})

test('lifetime totals add counts for count quests', () => {
  const water = habit('water', { type: 'count' })
  const gym = habit('gym')
  const totals = lifetimeTotals([water, gym], [
    { habitId: 'water', date: TODAY, count: 3 },
    { habitId: 'water', date: addDays(TODAY, -1), count: null },
    { habitId: 'gym', date: TODAY, count: null },
    { habitId: 'gone', date: TODAY, count: null },
  ])
  assert.deepEqual(totals, { water: 4, gym: 1 })
})

test('rank follows season XP', () => {
  assert.equal(rankFor(0).name, 'Ember')
  assert.equal(rankFor(499).name, 'Ember')
  assert.equal(rankFor(500).name, 'Kindled')
  assert.equal(rankFor(8000).name, 'Radiant')
  assert.equal(rankFor(8000).next, null)
  assert.deepEqual(rankFor(1600).next, { name: 'Forged', min: 3000 })
})

test('seasons are 66-day blocks from the anchor', () => {
  assert.deepEqual(seasonFor(null, TODAY), { number: 1, start: TODAY, end: addDays(TODAY, 65) })
  const anchor = addDays(TODAY, -70)
  const s = seasonFor(anchor, TODAY)
  assert.equal(s.number, 2)
  assert.equal(s.start, addDays(anchor, 66))
})

test('season XP counts only XP earned since the season began', () => {
  const h = habit('a', { active_from: addDays(TODAY, -2) })
  const summaries = {
    [addDays(TODAY, -2)]: { done: 1, baseXp: 10 },
    [addDays(TODAY, -1)]: { done: 1, baseXp: 10 },
    [TODAY]: { done: 1, baseXp: 10 },
  }
  const all = computeGameState({ habits: [h], summaries, programs: [], today: TODAY })
  const season = computeGameState({ habits: [h], summaries, programs: [], today: TODAY, seasonStart: TODAY })
  assert.equal(all.seasonXp, all.totalXp)
  // Today alone: 10 base + 25 perfect day + streak 3 × 2 = 41
  assert.equal(season.seasonXp, 41)
})

test('optional quests never count toward the day bar', () => {
  const a = habit('a')
  const dev = habit('dev', { optional: true })
  const s = computeGameState({ habits: [a, dev], summaries: { [TODAY]: { done: 1, baseXp: 10 } }, programs: [], today: TODAY })
  assert.equal(s.todayTotal, 1)
  assert.equal(s.todayCounts, true)
})

test('slots and Home Grounds: Hearth, then Court at level 6', () => {
  assert.equal(slotsForLevel(1), 1)
  assert.equal(slotsForLevel(6), 2)
  assert.equal(slotsForLevel(10), 3)
  assert.deepEqual(homeGroundsForLevel(5), ['hearth'])
  assert.deepEqual(homeGroundsForLevel(6), ['hearth', 'court'])
  assert.deepEqual(homeGroundsForLevel(12), ['hearth', 'court'])
})

test('quest bonus: Sworn Foe +2, Home Ground +1, mastery 5 +1', () => {
  const profile = { swornFoes: ['Doomscroll'], homeGrounds: ['hearth' as const] }
  const cook = { tags: ['doomscroll'], domain: 'hearth' as const }
  const lines = questBonus(cook, profile, 66)
  assert.deepEqual(lines.map((l) => l.label), ['Sworn Foe', 'Home Ground', 'Mastery'])
  assert.equal(bonusXp(lines), 4)
  assert.equal(questXp({ xp_value: 10, type: 'yes-no' }, null, bonusXp(lines)), 14)
  assert.equal(bonusXp(questBonus({ tags: [], domain: 'desk' }, profile, 3)), 0)
})

test('Karma mood follows the day', () => {
  const base = { done: 0, total: 4, counts: false, walkDone: false, hour: 9 }
  assert.equal(karmaMood(base), 'asleep')
  assert.equal(karmaMood({ ...base, done: 1 }), 'alert')
  assert.equal(karmaMood({ ...base, done: 2, counts: true, walkDone: true }), 'proud')
  assert.equal(karmaMood({ ...base, done: 4, counts: true }), 'zoomies')
  assert.equal(karmaMood({ ...base, done: 2, counts: true, hour: 17 }), 'waiting')
  assert.equal(karmaMood({ ...base, hour: 17, walkDone: null }), 'asleep')
})

test('CHARACTER window is 66 days', () => {
  assert.equal(CHARACTER.windowDays, 66)
})

test('a brand-new habit cannot max its attribute in one day', () => {
  const fan = habit('fan', { domain: 'devotion', optional: true, active_from: TODAY })
  const a = computeAttributes({ habits: [fan], completions: daily('fan', 1), weekly: [], reflectionDays: [], today: TODAY })
  // target = 14 days × 0.35 + 42 (flags) = 46.9 → 1 + round(19 / 46.9) = 1
  assert.equal(a.confidence, 1)
})

test('the five traits are Wisdom, Confidence, Strength, Discipline, Focus', () => {
  assert.deepEqual(ATTRIBUTES.map((a) => a.key), ['wisdom', 'confidence', 'strength', 'discipline', 'focus'])
})

test('reading feeds both Focus and Wisdom', () => {
  const read = habit('read', { domain: 'desk', legacy_key: 'habit_read_podcast' })
  const a = computeAttributes({ habits: [read], completions: daily('read', 47), weekly: [], reflectionDays: [], today: TODAY })
  assert.equal(a.focus, 20)
  // Wisdom's target is the reading days plus reflections: 46.2 + 46.2 → 47 / 92.4 → 1 + round(9.66) = 11
  assert.equal(a.wisdom, 11)
})

test('trait rating: 10 a point, lifetime; gained counts the last 7 days', () => {
  const desk = habit('desk', { domain: 'desk' })
  // 100 days of Desk, every day: rating 1,000, gained 70, form 20
  const r = traitRatings({ habits: [desk], completions: daily('desk', 100), weekly: [], reflectionDays: [], today: TODAY })
  assert.deepEqual(r.focus, { rating: 1000, gained: 70, form: 20 })
  assert.deepEqual(r.strength, { rating: 0, gained: 0, form: 1 })
})

test('quest streak counts back from today, or from yesterday before today is ticked', () => {
  const rows = daily('desk', 5)
  assert.equal(habitStreak(rows, 'desk', TODAY), 5)
  const notToday = rows.filter((r) => r.date !== TODAY)
  assert.equal(habitStreak(notToday, 'desk', TODAY), 4)
  assert.equal(habitStreak(rows, 'other', TODAY), 0)
  assert.equal(habitStreak(rows.filter((r) => r.date !== addDays(TODAY, -2)), 'desk', TODAY), 2)
})
