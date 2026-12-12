'use client'

import { MotivationWordmark } from '@/components/ui/motivation-logo'
import { Bar } from '@/components/ui/bar'
import { GOLD, RING_COLORS } from '@/lib/palette'
import type { GameState } from '@/types/game'

interface DashboardHeaderProps {
  date: string
  state: GameState
  /** Hide the level and XP bar (HUD set to off). */
  hideLevel?: boolean
}

function Flame({ lit }: { lit: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill={lit ? RING_COLORS.streak : 'none'} fillOpacity={lit ? 0.25 : 0} stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round" aria-hidden>
      <path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 01-10 0c0-1.6.6-2.8 1.5-3.8.3 1.4 1 2.3 2 2.8C10 9.5 10.5 6 12 3z" />
    </svg>
  )
}

function Shield() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round" aria-hidden>
      <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" />
    </svg>
  )
}

/** Wordmark and date on the left; level and its XP bar, streak and freezes on the right. */
export function DashboardHeader({ date, state, hideLevel }: DashboardHeaderProps) {
  const label = new Date(date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
  const pct = state.xpForLevel > 0 ? state.xpIntoLevel / state.xpForLevel : 0
  const lit = state.currentStreak > 0

  return (
    <header className="mb-5 flex items-center justify-between py-2 animate-fade-up">
      <div>
        <MotivationWordmark size="sm" />
        <p className="mt-1 pl-0.5 text-[11px] tracking-wide text-white/35">{label}</p>
      </div>
      {!hideLevel && (
        <div className="flex items-center gap-3">
          <span
            className={`flex items-center gap-1 text-sm font-semibold tabular-nums ${lit ? 'text-rose-300' : 'text-white/25'}`}
            title={`Streak ${state.currentStreak} days · best ${state.bestStreak}`}
          >
            <Flame lit={lit} />
            {state.currentStreak}
          </span>
          {state.freezes > 0 && (
            <span className="flex items-center gap-1 text-sm font-semibold tabular-nums text-sky-300/80" title="Streak freezes">
              <Shield />
              {state.freezes}
            </span>
          )}
          <div className="w-[60px]" title={`${state.xpIntoLevel} of ${state.xpForLevel} XP`}>
            <p className="flex items-baseline justify-between font-mono text-[10px] font-semibold tracking-[0.12em] text-white/40">
              LV<span className="font-display text-base font-black tabular-nums leading-none text-[#F3EAD8]">{state.level}</span>
            </p>
            <Bar value={pct} color={GOLD} height={4} className="mt-1" label={`Level ${state.level}: ${state.xpIntoLevel} of ${state.xpForLevel} XP`} />
          </div>
        </div>
      )}
    </header>
  )
}
