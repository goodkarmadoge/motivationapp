'use client'

import { useState } from 'react'
import { ATTRIBUTES, CHARACTER, abilityFill, formatModifier, type Attribute } from '@/lib/character'
import { ATTRIBUTE_COLORS, EMBER } from '@/lib/palette'
import type { Character } from '@/components/game/use-character'
import type { GameState } from '@/types/game'

// Simple line icons, one per ability.
const ABILITY_ICONS: Record<Attribute, string> = {
  strength: 'M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12',
  dexterity: 'M13 2L4 14h7l-1 8 9-12h-7l1-8z',
  constitution: 'M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z',
  intelligence: 'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2V5zM4 19a2 2 0 012-2h13',
  wisdom: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 12m-3 0a3 3 0 106 0 3 3 0 10-6 0',
  charisma: 'M4 5h16v11H9l-5 4V5z',
}

const SEGMENTS = 20
/** One block per point from 8 to 20. */
const SCORE_BLOCKS = CHARACTER.maxAttr - CHARACTER.minAttr

/** Level, XP and the six D&D abilities (8–20). Tap an ability for what feeds it. */
export function RatingCard({ character, state }: { character: Character; state: GameState }) {
  const [open, setOpen] = useState<Attribute | null>(null)
  const filled = state.xpForLevel > 0 ? Math.floor((state.xpIntoLevel / state.xpForLevel) * SEGMENTS) : 0
  const toNext = Math.max(state.xpForLevel - state.xpIntoLevel, 0)
  const picked = ATTRIBUTES.find((a) => a.key === open)

  return (
    <section className="mb-6 animate-fade-up">
      <h2 className="rpg-title mb-3 text-[2rem] leading-none">Ability Scores</h2>

      {/* Level and XP */}
      <div className="relative mt-5 rpg-card pb-4 pl-[7.5rem] pr-4 pt-4">
        <div
          className="absolute -left-1 -top-3 flex h-[5.75rem] w-[6.75rem] flex-col justify-center rounded-xl px-3 shadow-[3px_3px_0_rgba(0,0,0,0.5)]"
          style={{ backgroundColor: EMBER, clipPath: 'polygon(0 0, 100% 0, 100% 82%, 86% 100%, 0 100%)' }}
        >
          <span className="rpg-title text-[2.6rem] leading-none !text-[#F3EAD8]">{state.level}</span>
          <span className="mt-1 font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-[#0B0A09]/70">Level</span>
        </div>
        <p className="text-right">
          <span className="rpg-title block text-[1.75rem] leading-none tabular-nums">{state.totalXp.toLocaleString()}</span>
          <span className="text-xs text-white/45">XP earned</span>
        </p>
        <div className="mt-4 -ml-[6.5rem] flex gap-[3px] rounded-md border border-white/10 bg-black/30 p-1" aria-hidden="true">
          {Array.from({ length: SEGMENTS }, (_, i) => (
            <span key={i} className="h-3 flex-1 rounded-[2px]" style={{ backgroundColor: i < filled ? EMBER : 'rgba(255,255,255,0.08)' }} />
          ))}
        </div>
        <p className="-ml-[6.5rem] mt-2 text-center text-xs text-white/45">
          {toNext.toLocaleString()} XP to Lvl {state.level + 1}
        </p>
      </div>

      {/* Abilities */}
      <ul className="mt-3">
        {ATTRIBUTES.map((a) => {
          const r = character.ratings[a.key]
          const color = ATTRIBUTE_COLORS[a.key]
          const lit = Math.round(abilityFill(r.score) * SCORE_BLOCKS)
          return (
            <li key={a.key} className="border-b border-white/[0.08]">
              <button
                type="button"
                onClick={() => setOpen(open === a.key ? null : a.key)}
                aria-expanded={open === a.key}
                aria-label={`${a.label} ${r.score}, modifier ${formatModifier(r.score)}`}
                className="flex w-full items-center gap-3 py-3 text-left"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0" aria-hidden="true">
                  <path d={ABILITY_ICONS[a.key]} />
                </svg>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span className="font-mono text-[13px] font-bold uppercase tracking-[0.22em] text-white/80">{a.abbr}</span>
                    <span className="truncate text-xs text-white/40">{a.label}</span>
                    {r.gained > 0 && (
                      <span className="ml-auto text-[11px] font-bold tabular-nums text-emerald-400" title="Quests that fed it in the last 7 days">
                        ▲ {r.gained}
                      </span>
                    )}
                  </span>
                  <span className="mt-1.5 flex gap-[2px]" aria-hidden="true">
                    {Array.from({ length: SCORE_BLOCKS }, (_, i) => (
                      <span key={i} className="h-1.5 flex-1 rounded-[1px]" style={{ backgroundColor: i < lit ? color : 'rgba(255,255,255,0.08)' }} />
                    ))}
                  </span>
                </span>
                <span className="flex min-w-[5.75rem] shrink-0 items-baseline justify-end gap-1.5 pr-1">
                  <span className="rpg-title text-[2.25rem] leading-none tabular-nums">{r.score}</span>
                  <span className="font-mono text-[12px] font-bold tabular-nums" style={{ color }}>
                    {formatModifier(r.score)}
                  </span>
                </span>
              </button>
              {open === a.key && picked && <p className="-mt-1 pb-3 pl-8 text-xs text-white/45">{picked.blurb}</p>}
            </li>
          )
        })}
      </ul>
      <p className="mt-2 text-[11px] text-white/35">
        Scores run {CHARACTER.minAttr} to {CHARACTER.maxAttr} (max), from how steadily you fed each ability over the last {CHARACTER.windowDays} days. ▲ is quests this week.
      </p>
    </section>
  )
}
