import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  RULES,
  addDays,
  computeGameState,
  dayTarget,
  diffDays,
  levelFromXp,
  levelStartXp,
  programMode,
  questXp,
  todayBonusXp,
} from './game'
import type { Habit, Program, SummaryMap } from '../types/game'
import { localDateISO } from './habits'

const START = '2026-01-01'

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
    active_from: START,
    archived_on: null,
    ...over,
  }
}

function program(over: Partial<Program> = {}): Program {
  return {
    id: 'p1',
    name: '66-Day Reset',
    start_date: START,
    length_days: 66,
    hard_mode: false,
    status: 'active',
    ended_on: null,
    ...over,
  }
}

/** Builds summaries from a list of done-counts, one per day from START. */
function days(counts: number[]): SummaryMap {
  const map: SummaryMap = {}
  counts.forEach((done, i) => {
    if (done > 0) map[addDays(START, i)] = { done, baseXp: done * 10 }
  })
  return map
}

const FOUR = [habit('a'), habit('b'), habit('c'), habit('d')]

test('date helpers', () => {
  assert.equal(addDays('2026-02-28', 1), '2026-03-01')
  assert.equal(addDays('2026-01-01', -1), '2025-12-31')
  assert.equal(diffDays('2026-01-01', '2026-03-07'), 65)
})

test('level curve', () => {
  assert.equal(levelFromXp(0), 1)
  assert.equal(levelFromXp(99), 1)
  assert.equal(levelFromXp(100), 2)
  assert.equal(levelFromXp(299), 2)
  assert.equal(levelFromXp(300), 3)
  for (let level = 1; level < 60; level++) {
    assert.equal(levelFromXp(levelStartXp(level)), level)
    assert.equal(levelFromXp(levelStartXp(level + 1) - 1), level)
  }
})

test('quest XP and day targets', () => {
  assert.equal(questXp({ xp_value: 10, type: 'yes-no' }, null), 10)
  assert.equal(questXp({ xp_value: 10, type: 'count' }, 1), 10)
  assert.equal(questXp({ xp_value: 10, type: 'count' }, 3), 20)
  assert.equal(dayTarget(0, false), 0)
  assert.equal(dayTarget(1, false), 1)
  assert.equal(dayTarget(11, false), 6)
  assert.equal(dayTarget(11, true), 11)
})

test('empty history is level 1 with nothing earned', () => {
  const s = computeGameState({ habits: FOUR, summaries: {}, programs: [], today: START })
  assert.equal(s.totalXp, 0)
  assert.equal(s.level, 1)
  assert.equal(s.currentStreak, 0)
  assert.equal(s.todayTotal, 4)
  assert.equal(s.todayTarget, 2)
  assert.equal(s.program, null)
})

test('one counted day: base XP plus streak bonus', () => {
  const s = computeGameState({ habits: FOUR, summaries: days([2]), programs: [], today: START })
  assert.equal(s.totalXp, 20 + 2)
  assert.equal(s.currentStreak, 1)
  assert.equal(s.todayCounts, true)
})

test('a perfect day adds the perfect-day bonus', () => {
  const s = computeGameState({ habits: FOUR, summaries: days([4]), programs: [], today: START })
  assert.equal(s.totalXp, 40 + RULES.perfectDayXp + 2)
})

test('today being unfinished does not break the streak', () => {
  const s = computeGameState({
    habits: FOUR,
    summaries: days([2, 2, 2, 0]),
    programs: [],
    today: addDays(START, 3),
  })
  assert.equal(s.currentStreak, 3)
  assert.equal(s.todayCounts, false)
})

test('a missed past day resets the streak when no freeze is held', () => {
  const s = computeGameState({
    habits: FOUR,
    summaries: days([2, 2, 0, 2]),
    programs: [],
    today: addDays(START, 3),
  })
  assert.equal(s.currentStreak, 1)
  assert.equal(s.bestStreak, 2)
  assert.deepEqual(s.frozenDays, [])
})

test('a 7-day streak earns a freeze, which covers one missed day', () => {
  const earned = computeGameState({
    habits: FOUR,
    summaries: days([2, 2, 2, 2, 2, 2, 2]),
    programs: [],
    today: addDays(START, 6),
  })
  assert.equal(earned.freezes, 1)
  assert.equal(earned.currentStreak, 7)

  const used = computeGameState({
    habits: FOUR,
    summaries: days([2, 2, 2, 2, 2, 2, 2, 0, 2]),
    programs: [],
    today: addDays(START, 8),
  })
  assert.equal(used.freezes, 0)
  assert.equal(used.currentStreak, 8)
  assert.deepEqual(used.frozenDays, [addDays(START, 7)])

  const twoMisses = computeGameState({
    habits: FOUR,
    summaries: days([2, 2, 2, 2, 2, 2, 2, 0, 0, 2]),
    programs: [],
    today: addDays(START, 9),
  })
  assert.equal(twoMisses.currentStreak, 1)
})

test('freezes held never exceed the cap', () => {
  const s = computeGameState({
    habits: FOUR,
    summaries: days(Array(30).fill(2)),
    programs: [],
    today: addDays(START, 29),
  })
  assert.equal(s.freezes, RULES.maxFreezes)
})

test('streak milestones pay once', () => {
  const six = computeGameState({
    habits: FOUR,
    summaries: days(Array(6).fill(2)),
    programs: [],
    today: addDays(START, 5),
  })
  const seven = computeGameState({
    habits: FOUR,
    summaries: days(Array(7).fill(2)),
    programs: [],
    today: addDays(START, 6),
  })
  assert.equal(seven.totalXp - six.totalXp, 20 + 7 * 2 + RULES.milestones[7])
})

test('habits only count on days they were active', () => {
  const habits = [habit('a'), habit('late', { active_from: addDays(START, 1) }), habit('gone', { archived_on: addDays(START, 1) })]
  const s = computeGameState({ habits, summaries: days([2, 2]), programs: [], today: addDays(START, 1) })
  // Both days had 2 active habits and both were done: two perfect days.
  assert.equal(s.currentStreak, 2)
  assert.equal(s.totalXp, 40 + 2 * RULES.perfectDayXp + 2 + 4)
})

test('normal program: day number follows the calendar', () => {
  const s = computeGameState({
    habits: FOUR,
    summaries: days([2, 0, 2]),
    programs: [program()],
    today: addDays(START, 2),
  })
  assert.equal(s.program?.day, 3)
  assert.equal(s.program?.daysHit, 2)
  assert.equal(s.program?.restarts, 0)
  assert.equal(s.program?.completed, false)
})

test('normal program completes after its last day with a scaled bonus', () => {
  const before = computeGameState({
    habits: FOUR,
    summaries: days(Array(66).fill(4)),
    programs: [],
    today: addDays(START, 65),
  })
  const s = computeGameState({
    habits: FOUR,
    summaries: days(Array(66).fill(4)),
    programs: [program()],
    today: addDays(START, 65),
  })
  assert.equal(s.program?.completed, true)
  assert.equal(s.program?.day, 66)
  assert.equal(s.program?.completedOn, addDays(START, 65))
  assert.equal(s.totalXp - before.totalXp, RULES.programCompleteXp)
})

test('hard mode needs every quest; a miss drops XP and restarts the run', () => {
  const hard = [program({ hard_mode: true, mode: 'hard' })]
  const partial = computeGameState({
    habits: FOUR,
    summaries: days([3]),
    programs: hard,
    today: START,
  })
  assert.equal(partial.todayTarget, 4)
  assert.equal(partial.todayCounts, false)

  // Day 3 missed, day 4 not played yet: the drop is pending.
  const s = computeGameState({
    habits: FOUR,
    summaries: days([4, 4, 3]),
    programs: hard,
    today: addDays(START, 3),
  })
  assert.equal(s.program?.restarts, 1)
  assert.equal(s.program?.day, 1)
  assert.equal(s.currentStreak, 0)
  // days 1-2: 2×(40+25) + 2 + 4; day 3: +30 −50
  assert.equal(s.totalXp, 136 + 30 - RULES.hardDropXp)
  assert.deepEqual(s.pendingDrop, {
    amount: RULES.hardDropXp,
    missedOn: addDays(START, 2),
    recoverBy: addDays(START, 3),
  })
})

test('hard mode: hitting the bar the next day recovers the drop', () => {
  const s = computeGameState({
    habits: FOUR,
    summaries: days([4, 4, 3, 4]),
    programs: [program({ hard_mode: true, mode: 'hard' })],
    today: addDays(START, 3),
  })
  assert.equal(s.pendingDrop, null)
  assert.equal(s.program?.restarts, 1)
  assert.equal(s.currentStreak, 1)
  // As above, then day 4: 40+25+2, and the 50 comes back.
  assert.equal(s.totalXp, 136 + 30 + 67)
})

test('hard mode: missing again loses the drop for good', () => {
  const s = computeGameState({
    habits: FOUR,
    summaries: days([4, 4, 3, 3, 4]),
    programs: [program({ hard_mode: true, mode: 'hard' })],
    today: addDays(START, 4),
  })
  assert.equal(s.program?.restarts, 2)
  assert.equal(s.pendingDrop, null)
  // Day 3 drop lost; day 4 dropped too and is won back on day 5.
  assert.equal(s.totalXp, 136 + 30 - 50 + 30 + 67)
})

test('hard mode: an unclaimed drop expires after its window', () => {
  const s = computeGameState({
    habits: FOUR,
    summaries: days([4, 4, 3]),
    programs: [program({ hard_mode: true, mode: 'hard' })],
    today: addDays(START, 4),
  })
  // Day 4 was also missed, so day 3's drop is gone and day 4's pends.
  assert.equal(s.pendingDrop?.missedOn, addDays(START, 3))
  assert.equal(s.totalXp, 136 + 30 - 50 - 50)
})

test('rows from before migration 008 read hard_mode as Hard Mode', () => {
  assert.equal(programMode({ hard_mode: true }), 'hard')
  assert.equal(programMode({ hard_mode: false }), 'normal')
  assert.equal(programMode({ hard_mode: false, mode: 'last_stand' }), 'last_stand')
})

test('last stand: half the bar, no freezes, a miss costs a life', () => {
  const s = computeGameState({
    habits: FOUR,
    summaries: days([2, 2, 2, 2, 2, 2, 2, 0, 2]),
    programs: [program({ mode: 'last_stand', lives: 6 })],
    today: addDays(START, 8),
  })
  assert.equal(s.todayTarget, 2)
  assert.equal(s.freezes, 0)
  assert.deepEqual(s.frozenDays, [])
  assert.equal(s.currentStreak, 1)
  assert.equal(s.program?.mode, 'last_stand')
  assert.equal(s.program?.lives, 6)
  assert.equal(s.program?.livesLeft, 5)
  assert.equal(s.program?.day, 9)
  assert.equal(s.program?.fallenOnDay, null)
  assert.equal(s.pendingDrop, null)
  assert.deepEqual(s.program?.marks, ['hit', 'hit', 'hit', 'hit', 'hit', 'hit', 'hit', 'miss'])
})

test('last stand: at zero lives the run falls and stops applying', () => {
  // Three lives, three misses on days 2, 4 and 5.
  const s = computeGameState({
    habits: FOUR,
    summaries: days([4, 0, 4, 0, 0, 1, 1]),
    programs: [program({ mode: 'last_stand', lives: 3 })],
    today: addDays(START, 6),
  })
  assert.equal(s.program?.livesLeft, 0)
  assert.equal(s.program?.fallenOnDay, 5)
  assert.equal(s.program?.day, 5)
  assert.equal(s.program?.completed, false)
  // After the fall, normal rules apply again.
  assert.equal(s.todayTarget, 2)
})

test('last stand: XP is never taken away', () => {
  const s = computeGameState({
    habits: FOUR,
    summaries: days([4, 0, 0]),
    programs: [program({ mode: 'last_stand' })],
    today: addDays(START, 3),
  })
  assert.equal(s.totalXp, 40 + 25 + 2)
  assert.equal(s.program?.livesLeft, RULES.lastStandLives - 2)
})

test('hard mode shows the next day until today is done', () => {
  const s = computeGameState({
    habits: FOUR,
    summaries: days([4, 4, 0]),
    programs: [program({ hard_mode: true })],
    today: addDays(START, 2),
  })
  assert.equal(s.program?.day, 3)
  assert.equal(s.program?.restarts, 0)
})

test('an abandoned hard program stops applying after it ends', () => {
  const s = computeGameState({
    habits: FOUR,
    summaries: days([4, 0, 2]),
    programs: [program({ hard_mode: true, status: 'abandoned', ended_on: START })],
    today: addDays(START, 2),
  })
  assert.equal(s.program, null)
  // Day 2 is a normal-mode miss (no penalty); day 3 counts at the 50% bar.
  assert.equal(s.currentStreak, 1)
  assert.equal(s.totalXp, 40 + 25 + 2 + 20 + 2)
})

test('day boundary: a streak follows the local day, not the UTC day', () => {
  // Quests done on 10 and 11 Dec, Singapore time. At 01:00 SGT on 11 Dec
  // the UTC date is still 10 Dec; with the local date the second day is
  // today and the streak is 2.
  const summaries: SummaryMap = {
    '2026-12-10': { done: 4, baseXp: 40 },
    '2026-12-11': { done: 4, baseXp: 40 },
  }
  const habits = FOUR.map((h) => ({ ...h, active_from: '2026-12-01' }))
  const local = computeGameState({ habits, summaries, programs: [], today: localDateISO(new Date('2026-12-10T17:00:00Z'), 'Asia/Singapore') })
  assert.equal(local.currentStreak, 2)
  assert.equal(local.todayDone, 4)
  // Read with the UTC date, the app would still be on 10 Dec: the day
  // just ticked is not counted yet.
  const utc = computeGameState({ habits, summaries, programs: [], today: '2026-12-10' })
  assert.equal(utc.currentStreak, 1)
})

test('todayBonusXp: streak and milestone once the day counts, plus a perfect day', () => {
  const base = { todayCounts: false, currentStreak: 0, todayDone: 3, todayTotal: 6 }
  assert.equal(todayBonusXp(base), 0)
  assert.equal(todayBonusXp({ ...base, todayCounts: true, currentStreak: 1 }), RULES.streakXpPerDay)
  assert.equal(
    todayBonusXp({ ...base, todayCounts: true, currentStreak: 7, todayDone: 6 }),
    7 * RULES.streakXpPerDay + RULES.milestones[7] + RULES.perfectDayXp,
  )
  assert.equal(todayBonusXp({ ...base, todayCounts: true, currentStreak: 40 }), RULES.streakXpCapDays * RULES.streakXpPerDay)
})
