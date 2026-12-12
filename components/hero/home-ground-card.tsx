'use client'

import { CHARACTER, DOMAINS, HOME_GROUND_PATH } from '@/lib/character'
import { DOMAIN_COLORS } from '@/lib/palette'
import type { Character } from '@/components/game/use-character'

/** Home Grounds: Hearth from level 1, Court from level 6. Each quest there earns +1 XP. */
export function HomeGroundCard({ character }: { character: Character }) {
  const owned = character.profile.homeGrounds
  return (
    <section className="mb-5 rounded-[28px] border border-white/[0.06] bg-white/[0.02] p-4">
      <div className="flex items-baseline justify-between">
        <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">Home Ground</h3>
        <span className="text-[10px] text-white/30">+{CHARACTER.homeGroundBonusXp} XP each</span>
      </div>
      <ul className="mt-3 flex gap-2">
        {HOME_GROUND_PATH.map((d, i) => {
          const on = owned.includes(d)
          const color = DOMAIN_COLORS[d]
          return (
            <li
              key={d}
              title={DOMAINS[d].blurb}
              className="flex flex-1 items-center gap-2 rounded-2xl border px-3 py-2.5"
              style={on ? { borderColor: `${color}55`, background: `${color}14` } : { borderColor: 'rgba(255,255,255,0.06)' }}
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: on ? color : 'rgba(255,255,255,0.12)' }} />
              <span className={on ? 'text-sm font-semibold text-white/85' : 'text-sm text-white/30'}>{DOMAINS[d].label}</span>
              {!on && <span className="ml-auto text-[10px] tabular-nums text-white/30">Lv {CHARACTER.slotLevels[i - 1] ?? 1}</span>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
