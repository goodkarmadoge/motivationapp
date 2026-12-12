import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  isFriday,
  isValidTimeZone,
  localDateISO,
  scoreDailyLogUpdate,
  writesPillars,
  weekStartISO,
} from './habits'

// 2026-12-10 03:30 UTC: still Dec 9 in the Americas, already Dec 10 in Asia.
const AT = new Date('2026-12-10T03:30:00Z')

test('localDateISO uses the given zone, not UTC', () => {
  assert.equal(localDateISO(AT, 'UTC'), '2026-12-10')
  assert.equal(localDateISO(AT, 'America/Los_Angeles'), '2026-12-09')
  assert.equal(localDateISO(AT, 'America/New_York'), '2026-12-09')
  assert.equal(localDateISO(AT, 'Asia/Tokyo'), '2026-12-10')
})

test('localDateISO rolls over at local midnight', () => {
  // Midnight in New York (EST, UTC−5) is 05:00 UTC.
  assert.equal(localDateISO(new Date('2026-12-10T04:59:59Z'), 'America/New_York'), '2026-12-09')
  assert.equal(localDateISO(new Date('2026-12-10T05:00:00Z'), 'America/New_York'), '2026-12-10')
})

test('at 01:00 in Singapore the app is on the new day', () => {
  // 01:00 SGT (UTC+8) on 11 Dec is 17:00 UTC on 10 Dec.
  const oneAm = new Date('2026-12-10T17:00:00Z')
  assert.equal(localDateISO(oneAm, 'Asia/Singapore'), '2026-12-11')
  assert.equal(oneAm.toISOString().slice(0, 10), '2026-12-10') // the old UTC behaviour
})

test('an invalid zone falls back to the runtime zone instead of throwing', () => {
  assert.equal(isValidTimeZone('Not/AZone'), false)
  assert.equal(isValidTimeZone(undefined), false)
  assert.equal(isValidTimeZone('Europe/London'), true)
  assert.match(localDateISO(AT, 'Not/AZone'), /^\d{4}-\d{2}-\d{2}$/)
})

test('weekStartISO returns the Monday of the week', () => {
  assert.equal(weekStartISO('2026-12-10'), '2026-12-07') // Thursday
  assert.equal(weekStartISO('2026-12-07'), '2026-12-07') // Monday
  assert.equal(weekStartISO('2026-12-13'), '2026-12-07') // Sunday
  assert.equal(weekStartISO('2027-01-01'), '2026-12-28') // across a year
})

test('isFriday reads the given date', () => {
  assert.equal(isFriday('2026-12-11'), true)
  assert.equal(isFriday('2026-12-10'), false)
})

test('only writes that include a pillar score recompute daily_score', () => {
  assert.equal(writesPillars({ habit_step_count: 12000, habit_step_source: 'garmin', habit_10k_steps: true }), false)
  assert.equal(writesPillars({ evening_reflection: 'ok' }), false)
  assert.equal(writesPillars({ pillar_grounded: 3 }), true)
  assert.equal(writesPillars({ pillar_motivated: null }), true)
})

test('a partial update keeps the stored pillar score', () => {
  const stored = { pillar_happy: 4, pillar_healthy: 3, pillar_wealthy: 5, pillar_grounded: 2, pillar_motivated: 4 }
  // A step sync sends only step fields.
  assert.deepEqual(
    scoreDailyLogUpdate(stored, { habit_step_count: 12000, habit_step_source: 'garmin', habit_10k_steps: true }),
    { score: 18, max: 25 }
  )
  // A new pillar value is scored over the stored row.
  assert.equal(scoreDailyLogUpdate(stored, { pillar_happy: 1 }).score, 15)
  // No stored row yet.
  assert.equal(scoreDailyLogUpdate(null, { habit_step_count: 500 }).score, 0)
})
