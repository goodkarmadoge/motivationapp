'use client'

import { ATTRIBUTES } from '@/lib/character'
import { DEEDS_RULES } from '@/lib/deeds'
import { ATTRIBUTE_COLORS, GOLD } from '@/lib/palette'
import type { Feats } from './use-feats'
import { useDismissed } from './use-dismissed'

const LABEL = Object.fromEntries(ATTRIBUTES.map((a) => [a.key, a.label]))
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const formatShortDate = (d: string) => `${MONTHS[Number(d.slice(5, 7)) - 1]} ${Number(d.slice(8, 10))}`

interface SeasonRecapCardProps {
  feats: Feats
  /** On Quests the card can be dismissed; in Chronicle it stays. */
  dismissible?: boolean
}

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="flex-1 rounded-2xl bg-white/[0.03] px-2 py-2.5 text-center">
      <p className="text-xl font-bold tabular-nums text-white/90">{value}</p>
      <p className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-white/35">{label}</p>
    </div>
  )
}

/** One screen for the season that just ended. Season XP starts again; level and lifetime XP do not. */
export function SeasonRecapCard({ feats, dismissible }: SeasonRecapCardProps) {
  const recap = feats.lastSeason
  const [dismissed, dismiss] = useDismissed(`season-recap:${recap?.number ?? 0}`)
  if (!recap || (dismissible && dismissed)) return null
  const maxPoints = recap.attributes[0]?.points ?? 1

  return (
    <section className="mb-6 rounded-[28px] border border-white/[0.06] bg-white/[0.02] p-4 animate-fade-up" aria-label={`Season ${recap.number} recap`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">Season {recap.number} recap</h3>
          <p className="mt-0.5 text-[11px] text-white/35">
            {formatShortDate(recap.start)} – {formatShortDate(recap.end)}
          </p>
        </div>
        {dismissible && (
          <button type="button" onClick={dismiss} aria-label="Dismiss recap" className="-m-1 p-1 text-white/30 hover:text-white/60">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        )}
      </div>

      <div className="mt-3 flex gap-2">
        <Stat value={recap.daysHit} label="Days hit" />
        <Stat value={recap.bestStreak} label="Best run" />
        <Stat value={recap.trophies} label="Trophies" />
      </div>

      {recap.topMastery && (
        <p className="mt-3 text-xs text-white/55">
          Top quest: <span className="font-semibold text-white/85">{recap.topMastery.name}</span>{' '}
          <span className="tabular-nums text-white/40">×{recap.topMastery.total}</span>
        </p>
      )}

      {recap.attributes.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {recap.attributes.slice(0, 4).map((a) => (
            <li key={a.key} className="flex items-center gap-2 text-[11px] text-white/55">
              <span className="w-16">{LABEL[a.key]}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                <span className="block h-full rounded-full" style={{ width: `${(a.points / maxPoints) * 100}%`, background: ATTRIBUTE_COLORS[a.key] }} />
              </span>
              <span className="w-8 text-right tabular-nums text-white/40">{a.points}</span>
            </li>
          ))}
        </ul>
      )}

      {recap.deeds.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {recap.deeds.map((d) => (
            <li key={`${d.key}${d.tier}`} className="rounded-full border px-2 py-0.5 text-[11px]" style={{ borderColor: `${GOLD}55`, color: '#E3CB92' }}>
              {d.name}{d.oneOff ? '' : ` ${DEEDS_RULES.tierNames[d.tier - 1]}`}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
