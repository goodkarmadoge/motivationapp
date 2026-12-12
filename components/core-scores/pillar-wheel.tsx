import { CORE_PILLARS } from '@/lib/habits'
import type { DailyLog } from '@/types/habit'

const SIZE = 200
const C = SIZE / 2
const INNER = 34
const OUTER = 92
const GAP = 0.07 // radians trimmed from each side of a petal

/** An annulus wedge from angle a0 to a1 (radians), radius r0 to r1. */
function wedge(a0: number, a1: number, r0: number, r1: number): string {
  const p = (a: number, r: number) => `${(C + Math.cos(a) * r).toFixed(2)},${(C + Math.sin(a) * r).toFixed(2)}`
  const large = a1 - a0 > Math.PI ? 1 : 0
  return `M${p(a0, r0)} L${p(a0, r1)} A${r1},${r1} 0 ${large} 1 ${p(a1, r1)} L${p(a1, r0)} A${r0},${r0} 0 ${large} 0 ${p(a0, r0)}Z`
}

/** The five pillars as petals: each grows with its 1–5 score. The day's score sits in the middle. */
export function PillarWheel({ log, score, max }: { log: DailyLog; score: number; max: number }) {
  const step = (2 * Math.PI) / CORE_PILLARS.length
  const rated = CORE_PILLARS.filter((p) => log[p.dbKey] != null).length

  return (
    <div className="relative mx-auto mb-6 w-[200px] animate-fade-up">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="block w-full"
        role="img"
        aria-label={CORE_PILLARS.map((p) => `${p.label} ${(log[p.dbKey] as number | null) ?? 'not rated'}`).join(', ')}
      >
        {CORE_PILLARS.map((p, i) => {
          const a0 = -Math.PI / 2 - step / 2 + i * step + GAP
          const a1 = a0 + step - 2 * GAP
          const v = (log[p.dbKey] as number | null) ?? 0
          const r1 = INNER + ((OUTER - INNER) * v) / 5
          return (
            <g key={p.key}>
              <path d={wedge(a0, a1, INNER, OUTER)} fill={p.color} fillOpacity={0.13} />
              {v > 0 && (
                <path
                  d={wedge(a0, a1, INNER, r1)}
                  fill={p.color}
                  fillOpacity={0.85}
                  style={{ filter: `drop-shadow(0 0 6px ${p.color}66)`, transition: 'd 0.5s ease-out' }}
                />
              )}
            </g>
          )
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-semibold tabular-nums leading-none text-[#E3CB92]">{rated ? score : '—'}</span>
        <span className="mt-0.5 text-[10px] tabular-nums text-white/30">/{max}</span>
      </div>
    </div>
  )
}
