'use client'

import type { CorePillarDefinition } from '@/types/habit'

const SCORE_LABELS = ['', 'Low', 'Fair', 'Good', 'Great', 'Peak']

interface PillarScoreCardProps {
  pillar: CorePillarDefinition
  value: number | null
  onChange: (v: number) => void
  index?: number
}

/** One pillar on one line: five dots that grow from 1 to 5; tap one to rate. */
export function PillarScoreCard({ pillar, value, onChange, index = 0 }: PillarScoreCardProps) {
  return (
    <div
      className="flex items-center gap-3 rounded-2xl border border-white/[0.05] bg-white/[0.025] px-4 py-3 animate-fade-up"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: pillar.color }} />
      <div className="w-[4.75rem] shrink-0">
        <p className="text-sm font-medium text-white/80">{pillar.label}</p>
        <p className="h-3.5 text-[10px] font-semibold uppercase tracking-wide" style={{ color: value ? pillar.color : 'transparent' }}>
          {value ? SCORE_LABELS[value] : '·'}
        </p>
      </div>
      <div role="radiogroup" aria-label={pillar.label} className="flex flex-1 items-center justify-between">
        {[1, 2, 3, 4, 5].map((n) => {
          const filled = value !== null && n <= value
          const dot = 14 + n * 3
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={value === n}
              aria-label={`${n}, ${SCORE_LABELS[n]}`}
              onClick={() => onChange(n)}
              className="flex h-10 w-10 items-center justify-center rounded-full transition-transform active:scale-90"
            >
              <span
                className="rounded-full transition-all duration-200"
                style={{
                  width: dot,
                  height: dot,
                  background: filled ? pillar.color : 'transparent',
                  opacity: filled && n !== value ? 0.45 : 1,
                  border: filled ? 'none' : '1.5px solid rgba(255,255,255,0.14)',
                  boxShadow: value === n ? `0 0 12px ${pillar.color}88` : undefined,
                }}
              />
            </button>
          )
        })}
      </div>
    </div>
  )
}
