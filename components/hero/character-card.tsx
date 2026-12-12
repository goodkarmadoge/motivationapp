'use client'

import { Ring } from '@/components/ui/ring'
import { diffDays } from '@/lib/game'
import type { Character } from '@/components/game/use-character'
import type { Game } from '@/components/game/use-game'

interface CharacterCardProps {
  game: Game
  character: Character
  today: string
}

/** Rank tier colours (globals.css), as hex for SVG glows. */
const TIER_HEX: Record<number, string> = {
  1: '#8C7B68',
  2: '#B9825A',
  3: '#A9AEB4',
  4: '#C8A96E',
  5: '#E3CB92',
  6: '#F6EBCB',
}

/** Class and level inside a ring that fills with season XP toward the next rank. */
export function CharacterCard({ game, character, today }: CharacterCardProps) {
  const { rank } = character
  const { seasonXp, level } = game.state
  const color = TIER_HEX[rank.tier] ?? TIER_HEX[1]
  const nextMin = rank.next?.min ?? rank.min
  const pct = rank.next ? Math.min((seasonXp - rank.min) / (nextMin - rank.min), 1) : 1
  const daysLeft = diffDays(today, game.season.end) + 1

  return (
    <section
      className="mb-5 flex items-center gap-5 rounded-[28px] border border-white/[0.06] p-5 animate-fade-up"
      style={{ background: `radial-gradient(120% 90% at 0% 0%, ${color}1f 0%, rgba(255,255,255,0.015) 60%)` }}
    >
      <Ring
        value={pct}
        color={color}
        size={96}
        stroke={6}
        label={rank.next ? `${rank.name}: ${seasonXp} of ${nextMin} season XP to ${rank.next.name}` : `${rank.name}: top rank`}
      >
        <span className="text-[9px] font-semibold uppercase tracking-[0.2em] text-white/35">Lv</span>
        <span className="text-3xl font-semibold tabular-nums leading-none" style={{ color }}>
          {level}
        </span>
      </Ring>
      <div className="min-w-0">
        <h2 className="text-2xl font-semibold tracking-tight text-white/92">Ranger</h2>
        <p className="mt-1 text-sm font-semibold" style={{ color }}>
          {rank.name}
          {rank.next && <span className="font-normal text-white/30"> → {rank.next.name}</span>}
        </p>
        <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] px-2.5 py-1 text-[10px] tabular-nums text-white/45">
          Season {game.season.number} · {daysLeft}d left
        </p>
      </div>
    </section>
  )
}
