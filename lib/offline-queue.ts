// Offline queue for quest ticks. A tick is stored in IndexedDB before it
// is sent, and replayed in order when the connection returns. One entry
// is kept per (habit, date): the last write wins. The merge rules are
// pure functions (tested in lib/offline-queue.test.ts); the IndexedDB
// layer below them is a thin wrapper used only in the browser.

import type { QuestEntry } from '../types/game'
import { looksStale } from './stale-client'

export interface QueuedTick {
  /** `${habitId}|${date}` — one entry per habit per day. */
  key: string
  habitId: string
  date: string
  entry: QuestEntry
  /** Increasing write order. Replays run in this order. */
  seq: number
}

export function tickKey(habitId: string, date: string): string {
  return `${habitId}|${date}`
}

/** Adds a tick, replacing any queued tick for the same habit and day. */
export function mergeTick(queue: QueuedTick[], tick: QueuedTick): QueuedTick[] {
  return [...queue.filter((t) => t.key !== tick.key), tick].sort((a, b) => a.seq - b.seq)
}

/**
 * True when a failed save should stay queued: the device is offline or
 * the request never reached the server (fetch throws a TypeError).
 * Anything else is a server answer, and retrying will not change it.
 */
export function isNetworkFailure(err: unknown, online: boolean): boolean {
  // A page left open across a deploy calls server actions the server no longer has: keep the tick and retry.
  return !online || err instanceof TypeError || looksStale(err)
}

// ── IndexedDB ───────────────────────────────────────────────────────

const DB_NAME = 'motivation-offline'
const STORE = 'quest-ticks'

export function offlineQueueAvailable(): boolean {
  return typeof indexedDB !== 'undefined'
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'key' })
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function withStore<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb()
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode)
      const req = run(tx.objectStore(STORE))
      tx.oncomplete = () => resolve(req.result)
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

/** Stores a tick; an older tick for the same habit and day is replaced. */
export function putTick(tick: QueuedTick): Promise<IDBValidKey> {
  return withStore('readwrite', (s) => s.put(tick))
}

/** Every queued tick, oldest write first. */
export async function listTicks(): Promise<QueuedTick[]> {
  const all = await withStore<QueuedTick[]>('readonly', (s) => s.getAll())
  return all.sort((a, b) => a.seq - b.seq)
}

/** Removes a tick once sent, unless a newer write replaced it meanwhile. */
export async function removeTick(tick: QueuedTick): Promise<void> {
  const db = await openDb()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite')
      const store = tx.objectStore(STORE)
      const get = store.get(tick.key)
      get.onsuccess = () => {
        const current = get.result as QueuedTick | undefined
        if (current && current.seq === tick.seq) store.delete(tick.key)
      }
      tx.oncomplete = () => resolve()
      tx.onerror = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}
