import { Bar } from '@/components/ui/bar'
import { SceneArt } from '@/components/ui/scene-art'
import { CORE_PILLARS } from '@/lib/habits'
import type { DailyLog } from '@/types/habit'

/** The day's score, then the five pillars as five-block bars that fill with each 1–5 score. */
export function PillarBars({ log, score, max }: { log: DailyLog; score: number; max: number }) {
  const rated = CORE_PILLARS.filter((p) => log[p.dbKey] != null).length

  return (
    <section className="relative mb-6 overflow-hidden rpg-card p-5 animate-fade-up">
      <SceneArt scene="camp" strength={0.45} />
      <div className="relative flex items-baseline justify-between">
        <span className="rpg-label">Today</span>
        <span className="tabular-nums leading-none">
          <span className="font-display text-3xl font-black text-[#F3EAD8]">{rated ? score : '—'}</span>
          <span className="font-mono text-xs text-white/30">/{max}</span>
        </span>
      </div>
      <Bar value={rated ? score / max : 0} color="#FF6B1A" height={6} className="relative mt-2" label={`Day score ${score} of ${max}`} />
      <ul className="relative mt-4 space-y-2.5">
        {CORE_PILLARS.map((p) => {
          const v = (log[p.dbKey] as number | null) ?? 0
          return (
            <li key={p.key} className="grid grid-cols-[5.5rem_1fr_1.25rem] items-center gap-3">
              <span className="font-mono text-[11px] uppercase tracking-[0.12em]" style={{ color: p.color }}>
                {p.label}
              </span>
              <Bar value={v / 5} color={p.color} segments={5} height={8} label={`${p.label}: ${v || 'not rated'} of 5`} />
              <span className="text-right font-display text-sm font-black tabular-nums" style={{ color: v ? p.color : 'rgba(255,255,255,0.2)' }}>
                {v || '–'}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
