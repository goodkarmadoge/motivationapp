'use client'

import { RULES } from '@/lib/game'
import type { ProgramMode } from '@/types/game'

interface ProgramStartProps {
  busy: boolean
  onStart: (mode: ProgramMode) => void
}

const MODES: { mode: ProgramMode; name: string; rule: string; tone: string }[] = [
  {
    mode: 'normal',
    name: 'Normal',
    rule: 'Hit half your quests each day. Freezes protect the streak.',
    tone: 'border-[#C8A96E]/40 bg-[#C8A96E]/[0.12] text-[#E3CB92] hover:bg-[#C8A96E]/[0.18]',
  },
  {
    mode: 'last_stand',
    name: 'Last Stand',
    rule: `Half your quests. No freezes: a missed day costs one of ${RULES.lastStandLives} lives. At zero the run falls.`,
    tone: 'border-amber-400/30 bg-amber-400/[0.07] text-amber-200 hover:bg-amber-400/[0.12]',
  },
  {
    mode: 'hard',
    name: 'Hard Mode',
    rule: `Every quest. A miss drops ${RULES.hardDropXp} XP and sends you to day 1. Hit the bar the next day to win it back.`,
    tone: 'border-rose-400/30 bg-rose-400/[0.07] text-rose-200 hover:bg-rose-400/[0.12]',
  },
]

/** The three ways to start a program run. */
export function ProgramStart({ busy, onStart }: ProgramStartProps) {
  return (
    <div className="mt-3 space-y-2">
      {MODES.map((m) => (
        <button
          key={m.mode}
          type="button"
          disabled={busy}
          onClick={() => onStart(m.mode)}
          className={`w-full rounded-xl border px-3.5 py-2.5 text-left transition-all active:scale-[0.99] disabled:opacity-40 ${m.tone}`}
        >
          <span className="block text-xs font-semibold">Start in {m.name}</span>
          <span className="mt-0.5 block text-[11px] leading-snug text-white/45">{m.rule}</span>
        </button>
      ))}
    </div>
  )
}
