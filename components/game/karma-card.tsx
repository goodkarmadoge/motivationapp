'use client'

import Image from 'next/image'
import { useSyncExternalStore } from 'react'
import { karmaMood, type KarmaMood } from '@/lib/character'
import type { Game } from './use-game'

const LINES: Record<KarmaMood, string> = {
  asleep: 'Karma is asleep. Nothing done yet.',
  alert: 'Karma is up and watching.',
  proud: 'The day counts. Karma is proud.',
  zoomies: 'Every quest done. Zoomies.',
  waiting: 'Karma is waiting by the door.',
  sunglasses: 'Too cool.',
}

const noSubscribe = () => () => {}
/** Local hour, read after hydration (the server does not know it). */
const localHour = () => new Date().getHours()

interface KarmaCardProps {
  game: Game
  isToday: boolean
}

/** Karma on the Quests screen. Her mood follows the day; it is never stored. */
export function KarmaCard({ game, isToday }: KarmaCardProps) {
  const hour = useSyncExternalStore(noSubscribe, localHour, () => 9)
  const walk = game.quests.find((h) => h.legacy_key === 'habit_walk_karma')
  const walkDone = walk ? !!game.completions[walk.id]?.done : null
  const { todayDone, todayTotal, todayCounts } = game.state
  const mood = karmaMood({
    done: todayDone,
    total: todayTotal,
    counts: todayCounts,
    walkDone: isToday ? walkDone : null,
    hour: isToday ? hour : 0,
  })

  return (
    <div className="mb-5 flex items-center gap-4 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
      <Image
        src={`/karma/${mood}.webp`}
        alt={`Karma, ${mood === 'waiting' ? 'waiting by the door' : mood}`}
        width={72}
        height={72}
        className="rounded-xl"
      />
      <p className="text-sm text-white/55">{LINES[mood]}</p>
    </div>
  )
}
