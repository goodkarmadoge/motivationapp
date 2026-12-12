'use client'

import Image from 'next/image'
import { useSyncExternalStore } from 'react'
import { karmaMood, type KarmaMood } from '@/lib/character'
import { COMPANION, trinketFor } from '@/lib/companion'
import type { Companion } from './use-companion'
import type { Game } from './use-game'

const LINES: Record<KarmaMood, (name: string) => string> = {
  asleep: (n) => `${n} is asleep. Nothing done yet.`,
  alert: (n) => `${n} is up and watching.`,
  proud: (n) => `The day counts. ${n} is proud.`,
  zoomies: () => 'Every quest done. Zoomies.',
  waiting: (n) => `${n} is waiting by the door.`,
  sunglasses: () => 'Seven days of steps. Too cool.',
}

const noSubscribe = () => () => {}
/** Local hour, read after hydration (the server does not know it). */
const localHour = () => new Date().getHours()

interface KarmaCardProps {
  game: Game
  companion: Companion
  isToday: boolean
}

/** Karma on the Quests screen. Her mood follows the day; tap her to pet. */
export function KarmaCard({ game, companion, isToday }: KarmaCardProps) {
  const hour = useSyncExternalStore(noSubscribe, localHour, () => 9)
  const walk = game.quests.find((h) => h.legacy_key === 'habit_walk_karma')
  const walkDone = walk ? !!game.completions[walk.id]?.done : null
  const { todayDone, todayTotal, todayCounts } = game.state
  const dayMood = karmaMood({
    done: todayDone,
    total: todayTotal,
    counts: todayCounts,
    walkDone: isToday ? walkDone : null,
    hour: isToday ? hour : 0,
  })
  const mood: KarmaMood = isToday && companion.sunglasses ? 'sunglasses' : dayMood
  const { name, pet, gift, scout, guarded } = companion
  const found = trinketFor(gift)
  const showScout = isToday && scout && hour >= COMPANION.scoutHour

  return (
    <div className="mb-5 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={companion.petKarma}
          aria-label={`Pet ${name}`}
          className="shrink-0 rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C8A96E]/60"
        >
          <Image
            key={pet?.n ?? 0}
            src={`/karma/${mood}.webp`}
            alt={`${name}, ${mood === 'waiting' ? 'waiting by the door' : mood}`}
            width={72}
            height={72}
            className={pet ? `rounded-xl pet-${pet.motion}` : 'rounded-xl'}
          />
        </button>
        <div className="min-w-0" aria-live="polite">
          <p className="text-sm text-white/55">{pet ? pet.line : LINES[mood](name)}</p>
          {guarded && isToday && !pet && (
            <p className="mt-1 text-xs text-[#C8A96E]/70">{name} stood guard last night. A freeze kept your streak.</p>
          )}
          {showScout && !pet && (
            <p className="mt-1 text-xs text-white/35">
              {name} sniffs out tomorrow: <span className="text-white/55">{scout.name}</span>
            </p>
          )}
        </div>
      </div>
      {found && isToday && (
        <div className="mt-3 flex items-start justify-between gap-3 rounded-xl border border-[#C8A96E]/20 bg-[#C8A96E]/[0.05] px-3 py-2.5 animate-fade-up">
          <div>
            <p className="text-xs font-semibold text-[#C8A96E]/90">{name} brought you something: {found.name}</p>
            <p className="mt-0.5 text-xs italic text-white/40">{found.flavour}</p>
          </div>
          <button
            type="button"
            onClick={companion.dismissGift}
            className="shrink-0 text-[10px] uppercase tracking-widest text-white/35 hover:text-white/60"
          >
            Keep
          </button>
        </div>
      )}
    </div>
  )
}
