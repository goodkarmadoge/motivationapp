'use client'

import { useState } from 'react'
import { ATTRIBUTES, CHARACTER, type Attribute } from '@/lib/character'
import { ATTRIBUTE_COLORS, EMBER } from '@/lib/palette'
import { Segmented } from '@/components/ui/segmented'
import type { Character } from '@/components/game/use-character'
import type { GameState } from '@/types/game'

// Simple line icons, one per trait.
const TRAIT_ICONS: Record<Attribute, string> = {
  wisdom: 'M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.4 1 1.1 1 1.9V16h5v-.2c0-.8.4-1.5 1-1.9A6 6 0 0012 3z',
  confidence: 'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3zM9 12l2 2 4-4',
  strength: 'M12 3c2.5 3 4 5.6 4 8.5a4 4 0 01-8 0C8 8.6 9.5 6 12 3zM12 21v-5',
  discipline: 'M7 11V8a5 5 0 0110 0v3M5 11h14v10H5zM12 15v2',
  focus: 'M12 12m-8 0a8 8 0 1016 0 8 8 0 10-16 0M12 12m-3 0a3 3 0 106 0 3 3 0 10-6 0',
}

const SEGMENTS = 20
type View = 'rating' | 'form'

/** Level, XP and the five traits, as a rating sheet. Tap a trait for what feeds it. */
export function RatingCard({ character, state }: { character: Character; state: GameState }) {
  const [view, setView] = useState<View>('rating')
  const [open, setOpen] = useState<Attribute | null>(null)
  const filled = state.xpForLevel > 0 ? Math.floor((state.xpIntoLevel / state.xpForLevel) * SEGMENTS) : 0
  const toNext = Math.max(state.xpForLevel - state.xpIntoLevel, 0)
  const picked = ATTRIBUTES.find((a) => a.key === open)

  return (
    <section className="mb-6 animate-fade-up">
      <h2 className="rpg-title mb-3 text-[2rem] leading-none">Your Rating</h2>
      <Segmented
        label="Rating view"
        value={view}
        onChange={setView}
        options={[
          { value: 'rating', label: 'All-time rating' },
          { value: 'form', label: `Form · ${CHARACTER.windowDays}d` },
        ]}
      />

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

      {/* Traits */}
      <ul className="mt-3">
        {ATTRIBUTES.map((a) => {
          const r = character.ratings[a.key]
          const color = ATTRIBUTE_COLORS[a.key]
          const value = view === 'rating' ? r.rating.toLocaleString() : r.form
          return (
            <li key={a.key} className="border-b border-white/[0.08]">
              <button
                type="button"
                onClick={() => setOpen(open === a.key ? null : a.key)}
                aria-expanded={open === a.key}
                className="flex w-full items-center gap-3 py-3.5 text-left"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0" aria-hidden="true">
                  <path d={TRAIT_ICONS[a.key]} />
                </svg>
                <span className="flex-1 font-mono text-[13px] font-bold uppercase tracking-[0.22em] text-white/75">{a.label}</span>
                {view === 'rating' && r.gained > 0 && (
                  <span className="text-[11px] font-bold tabular-nums text-emerald-400" title="Gained in the last 7 days">
                    ▲ {r.gained}
                  </span>
                )}
                <span className="rpg-title min-w-[3ch] text-right text-[2.5rem] leading-none tabular-nums">
                  {value}
                  {view === 'form' && <span className="text-base text-white/30">/20</span>}
                </span>
              </button>
              {open === a.key && picked && <p className="-mt-1 pb-3 pl-8 text-xs text-white/45">{picked.blurb}</p>}
            </li>
          )
        })}
      </ul>
      <p className="mt-2 text-[11px] text-white/35">
        {view === 'rating'
          ? 'Rating grows with every quest that feeds a trait (10 a quest). ▲ is this week.'
          : `Form is how steadily you fed each trait over the last ${CHARACTER.windowDays} days, 1 to 20.`}
      </p>
    </section>
  )
}
