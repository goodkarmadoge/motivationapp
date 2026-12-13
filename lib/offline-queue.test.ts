import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isNetworkFailure, mergeTick, tickKey, type QueuedTick } from './offline-queue'

function tick(habitId: string, date: string, done: boolean, seq: number): QueuedTick {
  return { key: tickKey(habitId, date), habitId, date, entry: { done, count: null }, seq }
}

test('ticks replay in write order', () => {
  let q: QueuedTick[] = []
  q = mergeTick(q, tick('b', '2026-12-10', true, 2))
  q = mergeTick(q, tick('a', '2026-12-10', true, 1))
  q = mergeTick(q, tick('c', '2026-12-10', true, 3))
  assert.deepEqual(q.map((t) => t.habitId), ['a', 'b', 'c'])
})

test('last write per habit and day wins', () => {
  let q: QueuedTick[] = []
  q = mergeTick(q, tick('a', '2026-12-10', true, 1))
  q = mergeTick(q, tick('b', '2026-12-10', true, 2))
  q = mergeTick(q, tick('a', '2026-12-10', false, 3)) // un-ticked offline
  assert.equal(q.length, 2)
  assert.deepEqual(q.map((t) => [t.habitId, t.entry.done]), [['b', true], ['a', false]])
  // The same habit on another day is a separate entry.
  q = mergeTick(q, tick('a', '2026-12-09', true, 4))
  assert.equal(q.length, 3)
})

test('only network failures stay queued', () => {
  assert.equal(isNetworkFailure(new Error('Not authenticated'), false), true) // offline
  assert.equal(isNetworkFailure(new TypeError('Failed to fetch'), true), true)
  // A page left open across a deploy: its server action is gone; keep the tick for after the reload.
  assert.equal(isNetworkFailure(new Error('Server Action "abc" was not found on the server.'), true), true)
  assert.equal(isNetworkFailure(new Error('Not authenticated'), true), false)
})

test('IndexedDB store: last write wins, and a replaced tick is not deleted', async () => {
  await import('fake-indexeddb/auto')
  const { putTick, listTicks, removeTick } = await import('./offline-queue')
  const first = tick('a', '2026-12-10', true, 1)
  await putTick(first)
  await putTick(tick('b', '2026-12-10', true, 2))
  const newer = tick('a', '2026-12-10', false, 3)
  await putTick(newer)
  assert.deepEqual((await listTicks()).map((t) => [t.habitId, t.entry.done]), [['b', true], ['a', false]])
  // The send of `first` finishing late must not remove the newer write.
  await removeTick(first)
  assert.equal((await listTicks()).length, 2)
  await removeTick(newer)
  assert.deepEqual((await listTicks()).map((t) => t.habitId), ['b'])
})
