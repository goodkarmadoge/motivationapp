'use client'

import { useState } from 'react'
import { RULES } from '@/lib/game'
import type { GameState, ProgramMode } from '@/types/game'
import { ProgramStart } from './program-start'

interface ProgramCardProps {
  state: GameState
  onStart: (mode: ProgramMode) => Promise<void>
  onAbandon: () => Promise<void>
}

const LABEL = 'text-[10px] font-semibold uppercase tracking-[0.2em] text-white/28'
const MODE_TAG: Record<ProgramMode, string | null> = {
  normal: null,
  hard: 'text-rose-400/80',
  last_stand: 'text-amber-300/80',
}
const MODE_NAME: Record<ProgramMode, string> = { normal: 'Normal', hard: 'Hard Mode', last_stand: 'Last Stand' }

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

  const startButtons = <ProgramStart busy={busy} onStart={(mode) => run(() => onStart(mode))} />

  const fallen = program?.fallenOnDay != null
  if (!program || program.completed || fallen) {
    return (
      <section className="mb-8 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4 animate-fade-up">
        <p className={LABEL}>
          {fallen ? 'The run has fallen' : program ? 'Program complete' : `${RULES.programLength}-day program`}
        </p>
        <p className="mt-2 text-sm leading-relaxed text-white/55">
          {fallen
            ? `${program.name} fell on day ${program.fallenOnDay}, with ${program.daysHit} days hit. Every one of them still counts. Go again?`
            : program
            ? `You finished ${program.name}: ${program.daysHit} of ${program.length} days hit. Ready for another run?`
            : `Commit to ${RULES.programLength} days of your quests. Pick how hard the run should be.`}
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
            {MODE_TAG[program.mode] && (
              <span className={`ml-2 ${MODE_TAG[program.mode]}`}>{MODE_NAME[program.mode]}</span>
            )}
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
          {program.lives !== null && program.livesLeft !== null && (
            <p className="mt-1 flex justify-end gap-0.5" aria-label={`${program.livesLeft} of ${program.lives} lives left`}>
              {Array.from({ length: program.lives }, (_, i) => (
                <span key={i} className={i < (program.livesLeft ?? 0) ? 'text-amber-300' : 'text-white/15'} aria-hidden>
                  ♥
                </span>
              ))}
            </p>
          )}
        </div>
      </div>

      {state.pendingDrop && (
        <p className="mt-3 rounded-lg border border-rose-400/20 bg-rose-400/[0.06] px-3 py-2 text-[11px] leading-snug text-rose-200/90">
          {state.pendingDrop.amount} XP dropped on a missed day. Hit every quest today to win it back.
        </p>
      )}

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
