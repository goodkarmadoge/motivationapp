'use client'

import { useState } from 'react'
import { RULES } from '@/lib/game'
import type { GameState, ProgramMode, ProgramProgress } from '@/types/game'
import { ProgramStart } from './program-start'
import { ProgramDots } from './program-dots'
import { ModeIcon, MODE_STYLE } from './program-mode'

interface ProgramCardProps {
  state: GameState
  onStart: (mode: ProgramMode) => Promise<void>
  onAbandon: () => Promise<void>
}

const LABEL = 'text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35'
const SHELL = 'mb-8 rounded-[28px] border border-white/[0.06] bg-gradient-to-br from-white/[0.05] to-white/[0.01] p-5 animate-fade-up'

function Lives({ program }: { program: ProgramProgress }) {
  if (program.lives === null || program.livesLeft === null) return null
  return (
    <span className="flex gap-0.5" role="img" aria-label={`${program.livesLeft} of ${program.lives} lives left`}>
      {Array.from({ length: program.lives }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden>
          <path
            d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"
            fill={i < (program.livesLeft ?? 0) ? MODE_STYLE.last_stand.color : 'none'}
            stroke={i < (program.livesLeft ?? 0) ? MODE_STYLE.last_stand.color : 'rgba(255,255,255,0.18)'}
            strokeWidth={1.8}
          />
        </svg>
      ))}
    </span>
  )
}

/** The 66-day program: pick a mode and start, or follow the run as a field of days. */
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

  const fallen = program?.fallenOnDay != null
  if (!program || program.completed || fallen) {
    return (
      <section className={SHELL}>
        <p className={LABEL}>{fallen ? 'Fallen' : program ? 'Complete' : `${RULES.programLength}-day program`}</p>
        <p className="mt-1.5 text-lg font-semibold text-white/88">
          {fallen
            ? `Fell on day ${program.fallenOnDay} · ${program.daysHit} hit`
            : program
            ? `${program.daysHit} of ${program.length} days hit`
            : 'Pick your stakes'}
        </p>
        <ProgramStart busy={busy} onStart={(mode) => run(() => onStart(mode))} />
        {error && <p className="mt-2 text-xs text-rose-400">{error}</p>}
      </section>
    )
  }

  const style = MODE_STYLE[program.mode]
  const left = Math.max(state.todayTarget - state.todayDone, 0)

  return (
    <section className={SHELL}>
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: style.color }}>
          <ModeIcon mode={program.mode} className="h-3.5 w-3.5" />
          {style.name}
        </p>
        <Lives program={program} />
        {program.hardMode && program.restarts > 0 && (
          <span className="text-[10px] tabular-nums text-white/35">↺ {program.restarts}</span>
        )}
      </div>

      <div className="mt-3 flex items-center gap-5">
        <div className="shrink-0">
          <p className="tabular-nums leading-none">
            <span className="text-5xl font-semibold tracking-tight text-white/92">{program.day}</span>
            <span className="ml-1 text-base text-white/25">/{program.length}</span>
          </p>
          <p className="mt-2 text-[11px] tabular-nums text-white/40">{program.daysHit} hit</p>
        </div>
        <ProgramDots program={program} color={style.color} todayCounts={state.todayCounts} />
      </div>

      {state.pendingDrop && (
        <p className="mt-4 flex items-center justify-between rounded-full border border-rose-400/25 bg-rose-400/[0.07] px-3.5 py-1.5 text-[11px] text-rose-200">
          <span className="font-semibold tabular-nums">−{state.pendingDrop.amount} XP</span>
          <span className="text-rose-200/70">win it back today</span>
        </p>
      )}

      <div className="mt-4 flex items-center justify-between gap-3 text-[11px]">
        <span className="text-white/45 tabular-nums">
          {state.todayTotal === 0 ? 'No quests today' : state.todayCounts ? '✓ Today counts' : `${left} to go today`}
        </span>
        {confirmEnd ? (
          <span className="flex items-center gap-3 font-semibold">
            <button type="button" disabled={busy} onClick={() => run(onAbandon)} className="text-rose-400 hover:text-rose-300">
              End it
            </button>
            <button type="button" onClick={() => setConfirmEnd(false)} className="text-white/40 hover:text-white/70">
              Keep going
            </button>
          </span>
        ) : (
          <button type="button" onClick={() => setConfirmEnd(true)} className="font-semibold text-white/25 hover:text-white/55">
            End
          </button>
        )}
      </div>
      {error && <p className="mt-2 text-xs text-rose-400">{error}</p>}
    </section>
  )
}
