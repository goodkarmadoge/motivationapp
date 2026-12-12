'use client'

import type { GameState } from '@/types/game'

function FlameIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
      <path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 01-10 0c0-1.6.6-2.8 1.5-3.8.3 1.4 1 2.3 2 2.8C10 9.5 10.5 6 12 3z" />
    </svg>
  )
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
      <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z" />
    </svg>
  )
}

interface LevelBarProps {
  state: GameState
  /** Drop the card's own border and margin (the HUD frames it). */
  flush?: boolean
}

/** Level, XP progress, streak and streak freezes. Shown on every tab. */
export function LevelBar({ state, flush }: LevelBarProps) {
  const pct = state.xpForLevel > 0 ? Math.min(state.xpIntoLevel / state.xpForLevel, 1) : 0
  const streakLive = state.currentStreak > 0

  return (
    <div
      className={
        flush
          ? 'rounded-2xl bg-white/[0.03] px-4 py-3.5'
          : 'mb-5 rounded-2xl border border-white/[0.06] bg-white/[0.03] px-4 py-3.5 animate-fade-up'
      }
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/28">Level</span>
          <span className="text-2xl font-semibold tabular-nums leading-none text-[#C8A96E]">{state.level}</span>
        </div>
        <div className="flex items-center gap-3.5">
          <div
            className={`flex items-center gap-1 ${streakLive ? 'text-[#C8A96E]' : 'text-white/25'}`}
            title={`Best streak: ${state.bestStreak} days`}
          >
            <FlameIcon />
            <span className="text-sm font-semibold tabular-nums">{state.currentStreak}</span>
            <span className="text-[10px] uppercase tracking-widest text-white/28">day streak</span>
          </div>
          <div
            className={`flex items-center gap-1 ${state.freezes > 0 ? 'text-white/60' : 'text-white/20'}`}
            title="Streak freezes: each one covers a missed day"
          >
            <ShieldIcon />
            <span className="text-sm font-semibold tabular-nums">{state.freezes}</span>
          </div>
        </div>
      </div>

      <div
        className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]"
        role="progressbar"
        aria-label={`Level ${state.level} progress`}
        aria-valuemin={0}
        aria-valuemax={state.xpForLevel}
        aria-valuenow={state.xpIntoLevel}
      >
        <div
          className="h-full rounded-full bg-[#C8A96E] transition-all duration-700 ease-out"
          style={{ width: `${pct * 100}%` }}
        />
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] tabular-nums text-white/28">
        <span>
          {state.xpIntoLevel} / {state.xpForLevel} XP
        </span>
        <span>{state.totalXp.toLocaleString()} XP total</span>
      </div>
    </div>
  )
}
