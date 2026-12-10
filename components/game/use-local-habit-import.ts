'use client'

import { useEffect, type Dispatch, type SetStateAction } from 'react'
import { getGameData, importLocalHabits, type LocalHabitImport } from '@/app/dashboard/actions'
import type { CustomHabit, CustomHabitLog } from '@/lib/custom-habits'
import type { GameData } from '@/types/game'

const HABITS_KEY = 'motivation_custom_habits'
const LOG_PREFIX = 'motivation_custom_log_'
const DONE_KEY = 'motivation_custom_habits_migrated'

function readLocal(): LocalHabitImport[] {
  const habits = JSON.parse(localStorage.getItem(HABITS_KEY) ?? '[]') as CustomHabit[]
  if (!Array.isArray(habits) || habits.length === 0) return []

  const logs: Record<string, CustomHabitLog> = {}
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (!key?.startsWith(LOG_PREFIX)) continue
    logs[key.slice(LOG_PREFIX.length)] = JSON.parse(localStorage.getItem(key) ?? '{}') as CustomHabitLog
  }

  return habits.map((h) => {
    const log: LocalHabitImport['log'] = {}
    for (const [date, entries] of Object.entries(logs)) {
      if (entries[h.id]) log[date] = { done: !!entries[h.id].done, count: entries[h.id].count ?? null }
    }
    return {
      habit: { name: h.name, timeOfDay: h.timeOfDay, type: h.type },
      createdOn: (h.createdAt ?? '').slice(0, 10),
      log,
    }
  })
}

/**
 * Custom habits used to live only in this browser's localStorage. On first
 * load after the game update they are copied into the database, once. The
 * localStorage copy is left in place as a backup.
 */
export function useLocalHabitImport(
  enabled: boolean,
  selectedDate: string,
  today: string,
  setData: Dispatch<SetStateAction<GameData>>
): void {
  useEffect(() => {
    if (!enabled) return
    async function run() {
      try {
        if (localStorage.getItem(DONE_KEY)) return
        const items = readLocal()
        if (items.length > 0) {
          // Claim the import before the request so two tabs cannot both run it.
          localStorage.setItem(DONE_KEY, new Date().toISOString())
          try {
            await importLocalHabits(items, today)
          } catch (err) {
            localStorage.removeItem(DONE_KEY)
            throw err
          }
          const fresh = await getGameData(selectedDate, today)
          setData(fresh)
        } else {
          localStorage.setItem(DONE_KEY, new Date().toISOString())
        }
      } catch (err) {
        console.error('Custom habit import failed', err)
      }
    }
    run()
  }, [enabled, selectedDate, today, setData])
}
