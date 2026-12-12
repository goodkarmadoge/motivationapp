'use client'

import { Bar } from '@/components/ui/bar'
import { DEEDS_RULES } from '@/lib/deeds'
import type { Feats } from './use-feats'

const GOLD = '#FF6B1A'

function TrophyIcon({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke={color} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4z" />
      <path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6" />
    </svg>
  )
}

/** This week's trial: a bar that fills toward the goal, then a Trophy to claim. */
export function TrialCard({ feats }: { feats: Feats }) {
  const { trial } = feats
  if (!feats.enabled || !trial) return null
  const pct = trial.progress / trial.goal
  const color = feats.claimed || trial.done ? GOLD : '#8B5CF6'

  return (
    <section className="mb-6 flex items-center gap-4 rpg-card p-4 animate-fade-up">
      <div className="flex h-14 w-14 flex-shrink-0 flex-col items-center justify-center rounded-lg border-[1.5px]" style={{ borderColor: color }}>
        {trial.done ? <TrophyIcon color={GOLD} /> : <span className="font-display text-base font-black tabular-nums text-white/85">{trial.progress}<span className="text-xs text-white/35">/{trial.goal}</span></span>}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="rpg-label">Weekly Trial</h3>
          <span className="text-[10px] tabular-nums text-white/30">+{DEEDS_RULES.trophyXp} XP</span>
        </div>
        <p className="mt-0.5 text-sm font-semibold text-white/85">{trial.name}</p>
        <Bar value={pct} color={color} segments={trial.goal <= 14 ? trial.goal : undefined} height={6} className="mt-1.5" label={`${trial.progress} of ${trial.goal}`} />
        {feats.claimed ? (
          <p className="mt-0.5 text-xs leading-snug text-[#F3EAD8]/80">{trial.flavour}</p>
        ) : (
          <p className="mt-0.5 text-xs text-white/45">{trial.task}</p>
        )}
        {trial.done && !feats.claimed && (
          <button
            type="button"
            disabled={feats.busy}
            onClick={feats.claim}
            className="mt-2 rounded-full px-3.5 py-1 text-xs font-semibold text-black transition active:scale-95 disabled:opacity-50"
            style={{ background: GOLD }}
          >
            Claim Trophy
          </button>
        )}
        {feats.error && <p role="alert" className="mt-1.5 text-xs text-rose-300">{feats.error}</p>}
      </div>
    </section>
  )
}
