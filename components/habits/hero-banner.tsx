'use client'

import { useEffect, useState } from 'react'
import { Bar } from '@/components/ui/bar'
import { ATTRIBUTES, CHARACTER, abilityFill, formatModifier } from '@/lib/character'
import { ATTRIBUTE_COLORS, EMBER } from '@/lib/palette'
import { cn } from '@/lib/utils'
import type { Character } from '@/components/game/use-character'
import type { GameState } from '@/types/game'

const TIER_HEX: Record<number, string> = { 1: '#8C7B68', 2: '#B9825A', 3: '#A9AEB4', 4: '#FF6B1A', 5: '#F3EAD8', 6: '#F3EAD8' }
const SEGMENTS = 12
const LEVEL_UP_MS = 4000

interface HeroBannerProps {
  state: GameState
  character: Character
  /** XP earned on the day on screen. */
  xpToday: number
  /** Open the full Hero sheet. */
  onOpen?: () => void
}

/** The Ranger at the top of Quests: level, XP to the next one, today's XP, the six ability scores and the rank. */
export function HeroBanner({ state, character, xpToday, onOpen }: HeroBannerProps) {
  const { level, xpIntoLevel, xpForLevel } = state
  const [seenLevel, setSeenLevel] = useState(level)
  const [levelUp, setLevelUp] = useState(false)
  const rank = character.rank
  const rankColor = TIER_HEX[rank.tier] ?? TIER_HEX[1]

  // A higher level than last seen flags "Level up" for a few seconds.
  if (level !== seenLevel) {
    setSeenLevel(level)
    setLevelUp(level > seenLevel)
  }
  useEffect(() => {
    if (!levelUp) return
    const t = setTimeout(() => setLevelUp(false), LEVEL_UP_MS)
    return () => clearTimeout(t)
  }, [levelUp, level])

  const pct = xpForLevel > 0 ? xpIntoLevel / xpForLevel : 0
  const toNext = Math.max(xpForLevel - xpIntoLevel, 0)

  return (
    <section
      className="relative mb-5 overflow-hidden rounded-xl border-[1.5px] border-white/25 bg-[#161412] animate-fade-up"
      style={{ boxShadow: '3px 3px 0 rgba(255,255,255,0.08)' }}
      aria-label={`Level ${level}, ${xpIntoLevel} of ${xpForLevel} XP, ${xpToday} XP today, rank ${rank.name}`}
    >
      {/* The Ranger, painted, with breathing embers. */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/ranger-bust.webp" alt="" decoding="async" className="animate-ember absolute inset-y-0 right-0 h-full w-[72%] object-cover object-right" />
        <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, #161412 30%, rgba(22,20,18,0.75) 52%, rgba(22,20,18,0) 80%)' }} />
        <div className="absolute inset-x-0 bottom-0 h-1/2" style={{ background: 'linear-gradient(0deg, #161412 10%, transparent)' }} />
        {levelUp && <div className="animate-fade-in absolute inset-0" style={{ background: `radial-gradient(60% 80% at 25% 45%, ${EMBER}33, transparent 70%)` }} />}
      </div>

      <div className="relative p-4">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="rpg-title text-[1.6rem] leading-none">Ranger</h3>
            <p
              className={cn('mt-1 h-3 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-[#FF6B1A] transition-opacity', levelUp ? 'opacity-100' : 'opacity-0')}
              aria-live="polite"
            >
              {levelUp ? 'Level up' : ''}
            </p>
          </div>
          {onOpen && (
            <button
              type="button"
              onClick={onOpen}
              aria-label="Open Hero sheet"
              className="rounded-md border border-white/20 p-1.5 text-white/50 transition-colors hover:border-white/50 hover:text-white/85"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </button>
          )}
        </div>

        <div className="mt-1 flex items-end gap-2">
          <span className="rpg-title pb-2 text-2xl !text-white/45">LV</span>
          <span key={level} className="level-numeral animate-level-pop inline-block font-display text-[5.5rem] font-black leading-[0.9] tabular-nums">
            {level}
          </span>
        </div>

        <div className="mt-3 w-[62%]">
          <Bar value={pct} color={EMBER} segments={SEGMENTS} height={9} label={`${xpIntoLevel} of ${xpForLevel} XP to level ${level + 1}`} />
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold tabular-nums text-white/55">{toNext} XP to Lvl {level + 1}</span>
            {xpToday > 0 && (
              <span key={xpToday} className="animate-tag-bump rounded-[3px] bg-[#FF6B1A] px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-[#0B0A09]">
                +{xpToday} today
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-end justify-between gap-3">
          <ul className="grid flex-1 grid-cols-6 gap-1.5">
            {ATTRIBUTES.map((a) => {
              const score = character.attributes[a.key] ?? CHARACTER.minAttr
              return (
                <li key={a.key} title={`${a.label} ${score} (${formatModifier(score)})`}>
                  <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-white/55">
                    {a.abbr} <span className="text-white/90">{score}</span>
                  </p>
                  <Bar value={abilityFill(score)} color={ATTRIBUTE_COLORS[a.key]} height={4} className="mt-1" />
                </li>
              )
            })}
          </ul>
          <span
            className="shrink-0 rounded-[3px] border px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
            style={{ borderColor: rankColor, color: rankColor, background: `${rankColor}1a` }}
            title={rank.next ? `${rank.name} → ${rank.next.name} at ${rank.next.min} season XP` : rank.name}
          >
            {rank.name}
          </span>
        </div>
      </div>
    </section>
  )
}
