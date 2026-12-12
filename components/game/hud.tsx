'use client'

import { useEffect, useState } from 'react'
import { LevelBar } from './level-bar'
import type { GameState, HudMode } from '@/types/game'

/** Literal class names so Tailwind keeps them: border and text per rank tier. */
export const TIER_CLASSES: Record<number, { border: string; text: string; bg: string }> = {
  1: { border: 'border-tier-1', text: 'text-tier-1', bg: 'bg-tier-1' },
  2: { border: 'border-tier-2', text: 'text-tier-2', bg: 'bg-tier-2' },
  3: { border: 'border-tier-3', text: 'text-tier-3', bg: 'bg-tier-3' },
  4: { border: 'border-tier-4', text: 'text-tier-4', bg: 'bg-tier-4' },
  5: { border: 'border-tier-5', text: 'text-tier-5', bg: 'bg-tier-5' },
  6: { border: 'border-tier-6', text: 'text-tier-6', bg: 'bg-tier-6' },
}

interface HudProps {
  state: GameState
  mode: HudMode
  tier: number
  rankName: string
}

/** Past this scroll depth the full HUD collapses to one thin line. */
const COLLAPSE_AT = 140

/**
 * The game HUD. Full: the level bar with a rank border, collapsing to a
 * thin XP line while scrolling. Minimal: the thin line only. Off: nothing.
 */
export function Hud({ state, mode, tier, rankName }: HudProps) {
  const [scrolled, setScrolled] = useState(false)
  const [expanded, setExpanded] = useState(false)

  useEffect(() => {
    if (mode !== 'full') return
    const onScroll = () => setScrolled(window.scrollY > COLLAPSE_AT)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [mode])

  if (mode === 'off') return null
  const pct = state.xpForLevel > 0 ? Math.min(state.xpIntoLevel / state.xpForLevel, 1) : 0
  const tierClass = TIER_CLASSES[tier] ?? TIER_CLASSES[1]
  const showLine = mode === 'minimal' || scrolled

  return (
    <>
      {mode === 'full' && (
        <div className={`mb-5 rounded-2xl border ${tierClass.border}`} title={`Rank: ${rankName}`}>
          <LevelBar state={state} flush />
        </div>
      )}
      {showLine && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          aria-label={`Level ${state.level}, ${state.xpIntoLevel} of ${state.xpForLevel} XP, ${state.currentStreak} day streak. Tap for details.`}
          className="fixed top-0 left-0 right-0 z-40 border-b border-white/[0.06] bg-[#0C0C0C] shadow-[0_6px_16px_rgba(0,0,0,0.6)] animate-fade-in"
          style={{ paddingTop: 'env(safe-area-inset-top)' }}
        >
          <div className="mx-auto max-w-[430px] px-4 py-1.5 flex items-center gap-3">
            <span className={`text-[10px] font-semibold tabular-nums ${tierClass.text}`}>Lv {state.level}</span>
            <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/[0.08]">
              <div className="h-full rounded-full bg-[#C8A96E]" style={{ width: `${pct * 100}%` }} />
            </div>
            <span className="text-[10px] font-semibold tabular-nums text-[#C8A96E]">{state.currentStreak}d</span>
          </div>
          {expanded && (
            <div className="mx-auto max-w-[430px] px-4 pb-2 text-left">
              <LevelBar state={state} flush />
            </div>
          )}
        </button>
      )}
    </>
  )
}
