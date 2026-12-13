'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { setQuestCompletion } from '@/app/dashboard/actions'
import {
  isNetworkFailure,
  listTicks,
  mergeTick,
  offlineQueueAvailable,
  putTick,
  removeTick,
  tickKey,
  type QueuedTick,
} from '@/lib/offline-queue'
import type { QuestEntry } from '@/types/game'
import { reloadIfStale } from '@/lib/stale-client'

export interface OfflineQuests {
  /** Ticks saved on this device that have not reached the server yet. */
  pending: number
  /** Queues a tick and sends it. Rejects only when the server refuses it. */
  submit: (habitId: string, date: string, entry: QuestEntry) => Promise<void>
}

/**
 * Every quest tick goes through a queue: stored in IndexedDB (memory if
 * that is unavailable), then sent in write order. A tick that fails for
 * lack of a connection stays queued and is replayed when the browser
 * comes back online or the dashboard next loads.
 */
export function useOfflineQuests(enabled: boolean): OfflineQuests {
  const [pending, setPending] = useState(0)
  const memory = useRef<QueuedTick[]>([])
  const seq = useRef(0)
  const chain = useRef<Promise<void>>(Promise.resolve())
  const useIdb = enabled && offlineQueueAvailable()

  const read = useCallback(async (): Promise<QueuedTick[]> => (useIdb ? listTicks() : memory.current), [useIdb])
  const drop = useCallback(
    async (t: QueuedTick) => {
      if (useIdb) await removeTick(t)
      else memory.current = memory.current.filter((m) => m.key !== t.key || m.seq !== t.seq)
    },
    [useIdb]
  )

  /** Sends queued ticks oldest first; stops at the first network failure. */
  const flush = useCallback((): Promise<void> => {
    const run = async () => {
      let refused: unknown = null
      for (const t of await read()) {
        try {
          await setQuestCompletion(t.habitId, t.date, t.entry)
          await drop(t)
        } catch (err) {
          if (isNetworkFailure(err, navigator.onLine)) {
            // Online but the call failed: likely a new deploy. Stored ticks replay after the reload.
            if (useIdb && navigator.onLine) reloadIfStale(err)
            break
          }
          await drop(t) // the server refused it; retrying will not help
          refused = err
        }
      }
      setPending((await read()).length)
      if (refused) throw refused
    }
    const next = chain.current.then(run)
    chain.current = next.catch(() => {})
    return next
  }, [read, drop, useIdb])

  const submit = useCallback(
    async (habitId: string, date: string, entry: QuestEntry) => {
      // Date.now() keeps order across reloads; the counter breaks ties.
      const tick: QueuedTick = { key: tickKey(habitId, date), habitId, date, entry, seq: Date.now() * 1000 + (seq.current++ % 1000) }
      if (useIdb) await putTick(tick)
      else memory.current = mergeTick(memory.current, tick)
      setPending((await read()).length)
      await flush()
    },
    [useIdb, read, flush]
  )

  useEffect(() => {
    if (!enabled) return
    const replay = () => {
      flush().catch(() => {})
    }
    replay()
    window.addEventListener('online', replay)
    return () => window.removeEventListener('online', replay)
  }, [enabled, flush])

  return { pending, submit }
}
