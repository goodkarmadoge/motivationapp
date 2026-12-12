'use client'

import { useState } from 'react'
import { RULES } from '@/lib/game'
import type { GameState } from '@/types/game'

interface ProgramCardProps {
  state: GameState
  onStart: (hardMode: boolean) => Promise<void>
  onAbandon: () => Promise<void>
}

const LABEL = 'text-[10px] font-semibold uppercase tracking-[0.2em] text-white/28'
const BUTTON =
  'rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all active:scale-[0.98] disabled:opacity-40'

/** The 66-day program: start it, see the day you are on, or end it. */
export function ProgramCard({ state, onStart, onAbandon }: ProgramCardProps) {
  const [busy, setBusy] = useState(false)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const program = state.program

  async function run(job: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await job()
      setConfirmEnd(false)
    } catch {
      setError('That did not save. Try again.')
    } finally {
      setBusy(false)
    }
  }

  const startButtons = (
    <div className="mt-3 grid grid-cols-2 gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={() => run(() => onStart(false))}
        className={`${BUTTON} border-[#C8A96E]/40 bg-[#C8A96E]/15 text-[#C8A96E] hover:bg-[#C8A96E]/20`}
      >
        Start today
      </button>
      <button
        type="button"
        disabled={busy}
        onClick={() => run(() => onStart(true))}
        className={`${BUTTON} border-white/[0.1] bg-white/[0.04] text-white/60 hover:border-white/[0.2] hover:text-white/85`}
      >
        Start in Hard Mode
      </button>
    </div>
  )

  if (!program || program.completed) {
    return (
      <section className="mb-8 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4 animate-fade-up">
        <p className={LABEL}>{program ? 'Program complete' : `${RULES.programLength}-day program`}</p>
        <p className="mt-2 text-sm leading-relaxed text-white/55">
          {program
            ? `You finished ${program.name}: ${program.daysHit} of ${program.length} days hit. Ready for another run?`
            : 'Commit to 66 days of your quests. Hit at least half each day for it to count. Hard Mode needs every quest, and a missed day costs 50 XP and sends you back to day 1.'}
        </p>
        {startButtons}
        {error && <p className="mt-2 text-xs text-rose-400">{error}</p>}
      </section>
    )
  }

  const pct = Math.min((program.day - (state.todayCounts ? 0 : 1)) / program.length, 1)
  const left = Math.max(state.todayTarget - state.todayDone, 0)

  return (
    <section className="mb-8 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4 animate-fade-up">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className={LABEL}>
            {program.name}
            {program.hardMode && <span className="ml-2 text-rose-400/80">Hard Mode</span>}
          </p>
          <p className="mt-1.5 text-2xl font-semibold tabular-nums leading-none text-white/88">
            Day {program.day}
            <span className="ml-1.5 text-sm font-normal text-white/25">/ {program.length}</span>
          </p>
        </div>
        <div className="text-right text-[11px] leading-relaxed text-white/35 tabular-nums">
          <p>
            {program.daysHit} {program.daysHit === 1 ? 'day' : 'days'} hit
          </p>
          {program.hardMode && program.restarts > 0 && (
            <p>
              {program.restarts} {program.restarts === 1 ? 'restart' : 'restarts'}
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
        <div className="h-full rounded-full bg-[#C8A96E] transition-all duration-700 ease-out" style={{ width: `${pct * 100}%` }} />
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-xs text-white/45">
          {state.todayTotal === 0
            ? 'Add a habit to get today’s quests.'
            : state.todayDone >= state.todayTotal
            ? 'Perfect day. Every quest done.'
            : state.todayCounts
            ? 'Today counts. Finish the rest for a perfect day.'
            : `${left} more ${left === 1 ? 'quest' : 'quests'} for today to count.`}
        </p>
        {confirmEnd ? (
          <span className="flex flex-shrink-0 items-center gap-3 text-[11px] font-semibold">
            <button type="button" disabled={busy} onClick={() => run(onAbandon)} className="text-rose-400 hover:text-rose-300">
              End it
            </button>
            <button type="button" onClick={() => setConfirmEnd(false)} className="text-white/40 hover:text-white/70">
              Keep going
            </button>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmEnd(true)}
            className="flex-shrink-0 text-[11px] font-semibold text-white/25 underline underline-offset-2 hover:text-white/55"
          >
            End program
          </button>
        )}
      </div>
      {error && <p className="mt-2 text-xs text-rose-400">{error}</p>}
    </section>
  )
}
