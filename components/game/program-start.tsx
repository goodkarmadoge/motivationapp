'use client'

import { useState } from 'react'
import { RULES } from '@/lib/game'
import { cn } from '@/lib/utils'
import type { ProgramMode } from '@/types/game'
import { ModeIcon, MODE_STYLE } from './program-mode'

interface ProgramStartProps {
  busy: boolean
  onStart: (mode: ProgramMode) => void
}

const MODES: { mode: ProgramMode; spec: string; rule: string }[] = [
  { mode: 'normal', spec: '½ bar · freezes', rule: 'Hit half your quests a day. Freezes cover a missed day.' },
  {
    mode: 'last_stand',
    spec: `½ bar · ${RULES.lastStandLives} lives`,
    rule: `A missed day costs a life. Lose all ${RULES.lastStandLives} and the run falls.`,
  },
  {
    mode: 'hard',
    spec: `all · −${RULES.hardDropXp} XP`,
    rule: `Every quest. A miss drops ${RULES.hardDropXp} XP and resets to day 1; hit tomorrow to win it back.`,
  },
]

/** Pick a mode, read its one rule, start. */
export function ProgramStart({ busy, onStart }: ProgramStartProps) {
  const [picked, setPicked] = useState<ProgramMode>('normal')
  const rule = MODES.find((m) => m.mode === picked)?.rule
  const style = MODE_STYLE[picked]

  return (
    <div className="mt-4">
      <div role="radiogroup" aria-label="Program mode" className="grid grid-cols-3 gap-2">
        {MODES.map((m) => {
          const s = MODE_STYLE[m.mode]
          const on = picked === m.mode
          return (
            <button
              key={m.mode}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => setPicked(m.mode)}
              className={cn(
                'flex flex-col items-center gap-1.5 rounded-2xl border px-2 py-3 transition-all active:scale-[0.97]',
                on ? 'bg-white/[0.06]' : 'border-white/[0.06] bg-transparent opacity-60 hover:opacity-90'
              )}
              style={on ? { borderColor: `${s.color}66`, boxShadow: `0 0 18px ${s.color}22` } : undefined}
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full" style={{ background: `${s.color}22`, color: s.color }}>
                <ModeIcon mode={m.mode} className="h-[18px] w-[18px]" />
              </span>
              <span className="text-xs font-semibold text-white/85">{s.name}</span>
              <span className="text-[10px] tabular-nums text-white/40">{m.spec}</span>
            </button>
          )
        })}
      </div>
      <p className="mt-3 min-h-[2.5em] text-xs leading-snug text-white/50">{rule}</p>
      <button
        type="button"
        disabled={busy}
        onClick={() => onStart(picked)}
        className="mt-2 w-full rounded-full py-2.5 text-sm font-semibold text-[#0C0C0C] transition-all active:scale-[0.99] disabled:opacity-40"
        style={{ background: style.color }}
      >
        Start {style.name}
      </button>
    </div>
  )
}
