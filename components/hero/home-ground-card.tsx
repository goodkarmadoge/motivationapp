'use client'

import { CHARACTER, DOMAINS, HOME_GROUND_PATH } from '@/lib/character'
import type { Character } from '@/components/game/use-character'

/** Home Grounds: Hearth from level 1, Court from level 6. Each quest there earns +1 XP. */
export function HomeGroundCard({ character }: { character: Character }) {
  const owned = character.profile.homeGrounds
  const next = HOME_GROUND_PATH.find((d) => !owned.includes(d))
  return (
    <section className="mb-5 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3.5">
      <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">Home Ground</h3>
      <ul className="mt-2 space-y-1.5">
        {owned.map((d) => (
          <li key={d} className="flex items-baseline justify-between">
            <span className="text-sm font-semibold text-[#C8A96E]">{DOMAINS[d].label}</span>
            <span className="text-[11px] text-white/40">{DOMAINS[d].blurb}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-white/40">
        Quests here earn +{CHARACTER.homeGroundBonusXp} XP.
        {next && ` ${DOMAINS[next].label} joins at level ${CHARACTER.slotLevels[0]}.`}
      </p>
    </section>
  )
}
