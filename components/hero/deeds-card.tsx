'use client'

import { trialByKey } from '@/lib/deeds'
import type { Feats } from '@/components/game/use-feats'

/** Tier colours: unearned, then bronze, silver, gold (the rank palette). */
const TIER = ['rgba(255,255,255,0.12)', '#B9825A', '#A9AEB4', '#E3CB92']

function Medallion({ tier, oneOff }: { tier: number; oneOff: boolean }) {
  const color = TIER[oneOff && tier > 0 ? 3 : tier]
  return (
    <svg viewBox="0 0 40 40" className="h-10 w-10 flex-shrink-0" aria-hidden>
      <circle cx="20" cy="20" r="16" fill={tier > 0 ? `${color}1a` : 'none'} stroke={color} strokeWidth={1.5} />
      <circle cx="20" cy="20" r="11" fill="none" stroke={color} strokeOpacity={0.45} strokeWidth={1} />
      {oneOff ? (
        <path d="M20 13l2 5h5l-4 3 1.5 5-4.5-3-4.5 3 1.5-5-4-3h5z" fill={tier > 0 ? color : 'none'} stroke={color} strokeWidth={0.8} />
      ) : (
        [0, 1, 2].map((i) => <circle key={i} cx={14 + i * 6} cy="20" r="1.8" fill={i < tier ? color : 'rgba(255,255,255,0.12)'} />)
      )}
    </svg>
  )
}

/** Deeds as medallions with tier pips, and a shelf of Trophies from Weekly Trials. */
export function DeedsCard({ feats }: { feats: Feats }) {
  if (!feats.enabled) return null
  const earned = feats.deeds.filter((d) => d.tier > 0).length

  return (
    <section className="mb-5 rounded-[28px] border border-white/[0.06] bg-white/[0.02] p-4">
      <div className="flex items-baseline justify-between">
        <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">Deeds</h3>
        <span className="text-[10px] tabular-nums text-white/30">{earned} of {feats.deeds.length}</span>
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-3">
        {feats.deeds.map((d) => (
          <li key={d.key} className="flex items-center gap-2.5" title={d.oneOff ? d.unit : `${d.value} ${d.unit}`}>
            <Medallion tier={d.tier} oneOff={d.oneOff} />
            <span className="min-w-0">
              <span className={`block truncate text-[13px] ${d.tier > 0 ? 'font-semibold text-white/85' : 'text-white/40'}`}>
                {d.oneOff && d.tier === 0 ? '???' : d.name}
              </span>
              <span className="block text-[10px] tabular-nums text-white/35">
                {d.oneOff ? (d.tier > 0 ? d.unit : 'Hidden') : d.next === null ? 'Complete' : `${d.value}/${d.next} ${d.unit}`}
              </span>
            </span>
          </li>
        ))}
      </ul>

      <h4 className="mb-2 mt-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">Trophies</h4>
      {feats.trophies.length === 0 ? (
        <p className="text-xs text-white/35">Finish a Weekly Trial to earn one.</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {[...feats.trophies].reverse().map((t) => {
            const trial = trialByKey(t.trial)
            return (
              <li
                key={t.weekStart}
                title={trial?.flavour}
                className="flex items-center gap-1.5 rounded-full border border-[#C8A96E]/30 bg-[#C8A96E]/[0.08] px-2.5 py-1 text-[11px] text-[#E3CB92]"
              >
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M8 4h8v5a4 4 0 0 1-8 0V4zM12 13v4M9 20h6" />
                </svg>
                {trial?.name ?? 'Trophy'}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
