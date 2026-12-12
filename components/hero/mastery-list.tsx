'use client'

import { TIER_CLASSES } from '@/components/game/hud'
import { CHARACTER } from '@/lib/character'
import type { Character } from '@/components/game/use-character'

/** A crest: outline from mastery 1, filled from 3, in the rank's tier colour from 5. */
function Crest({ level, rankTier }: { level: number; rankTier: number }) {
  const tier = level >= CHARACTER.masteryBonusLevel ? TIER_CLASSES[rankTier] : null
  const color = tier ? tier.text : level > 0 ? 'text-[#C8A96E]' : 'text-white/15'
  return (
    <svg viewBox="0 0 24 24" className={`h-5 w-5 ${color}`} aria-hidden="true">
      <path
        d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z"
        fill={level >= 3 ? 'currentColor' : 'none'}
        fillOpacity={level >= 3 ? 0.25 : 0}
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Mastery per habit from lifetime completions. */
export function MasteryList({ character }: { character: Character }) {
  return (
    <section className="mb-5 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3.5">
      <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">Mastery</h3>
      <ul className="mt-2 space-y-2">
        {character.mastery.map(({ habit, total, level, toNext }) => (
          <li key={habit.id} className="flex items-center gap-3">
            <Crest level={level} rankTier={character.rank.tier} />
            <span className="flex-1 truncate text-sm text-white/70">{habit.name}</span>
            <span className="text-[10px] tabular-nums text-white/35">
              {level === 0 ? 'Not yet' : `M${level}`} · {total}
              {toNext !== null && ` (+${toNext})`}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[10px] text-white/30">Mastery 5 adds +1 XP to that quest.</p>
    </section>
  )
}
