'use client'

import { PERKS, perkCost, perkPoints } from '@/lib/trailcraft'
import type { Trail } from '@/components/game/use-trail'

const GOLD = '#C8A96E'

/** Trailcraft perks: one point a level from level 2; one respec a season. */
export function PerkCard({ trail, level, perks }: { trail: Trail; level: number; perks: string[] }) {
  if (!trail.enabled) return null
  const points = perkPoints(level)
  const left = points - perkCost(perks)

  return (
    <section className="mb-5 rounded-[28px] border border-white/[0.06] bg-white/[0.02] p-4">
      <div className="flex items-baseline justify-between">
        <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">Trailcraft</h3>
        <span className="text-[10px] tabular-nums" style={{ color: left > 0 ? GOLD : 'rgba(255,255,255,0.3)' }}>
          {left} of {points} {points === 1 ? 'point' : 'points'} left
        </span>
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-2">
        {PERKS.map((p) => {
          const owned = perks.includes(p.key)
          const affordable = p.live && !owned && p.cost <= left
          return (
            <li key={p.key}>
              <button
                type="button"
                disabled={!affordable || trail.busy}
                onClick={() => trail.learn([...perks, p.key])}
                aria-pressed={owned}
                title={p.effect}
                className="flex h-full w-full flex-col items-start rounded-2xl border px-3 py-2.5 text-left transition enabled:active:scale-[0.98]"
                style={
                  owned
                    ? { borderColor: `${GOLD}66`, background: `${GOLD}17` }
                    : { borderColor: 'rgba(255,255,255,0.06)', opacity: p.live ? 1 : 0.45 }
                }
              >
                <span className="flex w-full items-center justify-between gap-2">
                  <span className={owned ? 'text-sm font-semibold text-white/90' : 'text-sm text-white/70'}>{p.name}</span>
                  <span className="flex gap-0.5" aria-label={`${p.cost} ${p.cost === 1 ? 'point' : 'points'}`}>
                    {Array.from({ length: p.cost }, (_, i) => (
                      <span key={i} className="h-1.5 w-1.5 rounded-full" style={{ background: owned || affordable ? GOLD : 'rgba(255,255,255,0.15)' }} />
                    ))}
                  </span>
                </span>
                <span className="mt-1 text-[11px] leading-snug text-white/40">{p.live ? p.effect : 'Soon'}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {perks.length > 0 && (
        <button
          type="button"
          disabled={!trail.canRespec || trail.busy}
          onClick={trail.respec}
          className="mt-3 text-[11px] text-white/40 underline-offset-2 hover:underline disabled:no-underline disabled:opacity-50"
        >
          {trail.canRespec ? 'Respec (once a season)' : 'Respec used this season'}
        </button>
      )}
      {trail.error && <p role="alert" className="mt-1.5 text-xs text-rose-300">{trail.error}</p>}
    </section>
  )
}
