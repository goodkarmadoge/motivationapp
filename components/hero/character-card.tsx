'use client'

import { TIER_CLASSES } from '@/components/game/hud'
import { diffDays } from '@/lib/game'
import type { Character } from '@/components/game/use-character'
import type { Game } from '@/components/game/use-game'

interface CharacterCardProps {
  game: Game
  character: Character
  today: string
}

/** Class, level, rank and season progress. */
export function CharacterCard({ game, character, today }: CharacterCardProps) {
  const { rank } = character
  const { seasonXp, level } = game.state
  const tier = TIER_CLASSES[rank.tier]
  const nextMin = rank.next?.min ?? rank.min
  const pct = rank.next ? Math.min((seasonXp - rank.min) / (nextMin - rank.min), 1) : 1
  const daysLeft = diffDays(today, game.season.end) + 1

  return (
    <section className={`mb-5 rounded-2xl border ${tier.border} bg-white/[0.03] px-4 py-4 animate-fade-up`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">Class</p>
          <h2 className="mt-0.5 text-xl font-semibold text-white/90">Ranger</h2>
          <p className="mt-0.5 font-serif text-xs italic text-white/40">Skilled, charismatic and useful.</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">Level</p>
          <p className="text-2xl font-semibold tabular-nums leading-tight text-[#C8A96E]">{level}</p>
        </div>
      </div>

      <div className="mt-4 flex items-baseline justify-between">
        <p className={`text-sm font-semibold ${tier.text}`}>{rank.name}</p>
        <p className="text-[10px] tabular-nums text-white/35">
          Season {game.season.number} · {daysLeft} {daysLeft === 1 ? 'day' : 'days'} left
        </p>
      </div>
      <div
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]"
        role="progressbar"
        aria-label="Season rank progress"
        aria-valuemin={rank.min}
        aria-valuemax={nextMin}
        aria-valuenow={seasonXp}
      >
        <div className={`h-full rounded-full ${tier.bg}`} style={{ width: `${pct * 100}%` }} />
      </div>
      <p className="mt-1.5 text-[10px] tabular-nums text-white/30">
        {rank.next
          ? `${seasonXp.toLocaleString()} / ${nextMin.toLocaleString()} season XP to ${rank.next.name}`
          : `${seasonXp.toLocaleString()} season XP · top rank`}
      </p>
    </section>
  )
}
