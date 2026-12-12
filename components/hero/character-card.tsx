'use client'

import { Bar } from '@/components/ui/bar'
import { SceneArt } from '@/components/ui/scene-art'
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
  4: '#FF6B1A',
  5: '#F3EAD8',
  6: '#F3EAD8',
}

/** Class and level, with a bar that fills with season XP toward the next rank. */
export function CharacterCard({ game, character, today }: CharacterCardProps) {
  const { rank } = character
  const { seasonXp, level } = game.state
  const color = TIER_HEX[rank.tier] ?? TIER_HEX[1]
  const nextMin = rank.next?.min ?? rank.min
  const pct = rank.next ? Math.min((seasonXp - rank.min) / (nextMin - rank.min), 1) : 1
  const daysLeft = diffDays(today, game.season.end) + 1

  return (
    <section
      className="relative mb-5 overflow-hidden rpg-card p-5 animate-fade-up">
      <SceneArt scene="ranger" />
      <div className="relative flex min-h-[96px] items-center gap-5">
      <div className="flex h-[76px] w-[76px] shrink-0 flex-col items-center justify-center rounded-lg border-[1.5px]" style={{ borderColor: color, boxShadow: `3px 3px 0 ${color}40` }}>
        <span className="rpg-label !text-[9px]">Lv</span>
        <span className="font-display text-3xl font-black tabular-nums leading-none" style={{ color }}>
          {level}
        </span>
      </div>
      <div className="min-w-0">
        <h2 className="rpg-title text-[26px]">Ranger</h2>
        <p className="mt-1 text-sm font-semibold" style={{ color }}>
          {rank.name}
          {rank.next && <span className="font-normal text-white/30"> → {rank.next.name}</span>}
        </p>
        <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] px-2.5 py-1 text-[10px] tabular-nums text-white/45">
          Season {game.season.number} · {daysLeft}d left
        </p>
      </div>
      </div>
      <Bar
        value={pct}
        color={color}
        segments={12}
        height={7}
        className="relative mt-4"
        label={rank.next ? `${rank.name}: ${seasonXp} of ${nextMin} season XP to ${rank.next.name}` : `${rank.name}: top rank`}
      />
      <p className="relative mt-1.5 text-right font-mono text-[10px] tabular-nums text-white/35">
        {rank.next ? `${Math.max(nextMin - seasonXp, 0)} season XP to ${rank.next.name}` : 'Top rank'}
      </p>
    </section>
  )
}
