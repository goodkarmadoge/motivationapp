'use client'

import { HabitIcon, hasHabitIcon } from '@/components/ui/habit-icons'
import { Ring } from '@/components/ui/ring'
import { MASTERY_THRESHOLDS } from '@/lib/character'
import { habitColor } from '@/lib/palette'
import type { Character } from '@/components/game/use-character'

/** Mastery per habit: the ring fills toward the next level; the badge is the level. */
export function MasteryList({ character }: { character: Character }) {
  return (
    <section className="mb-5 rounded-[28px] border border-white/[0.06] bg-white/[0.02] p-4">
      <div className="flex items-baseline justify-between px-1">
        <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">Mastery</h3>
        <span className="text-[10px] text-white/30">M5 · +1 XP</span>
      </div>
      <ul className="mt-4 grid grid-cols-4 gap-x-2 gap-y-4">
        {character.mastery.map(({ habit, total, level, toNext }) => {
          const color = habitColor(habit)
          const floor = level === 0 ? 0 : MASTERY_THRESHOLDS[level - 1]
          const pct = toNext === null ? 1 : (total - floor) / (total - floor + toNext)
          const key = habit.icon_key ?? ''
          return (
            <li key={habit.id} className="flex flex-col items-center gap-1.5" title={`${habit.name}: ${total} done`}>
              <div className="relative">
                <Ring value={pct} color={color} size={54} stroke={4} label={`${habit.name}: mastery ${level}, ${total} done`}>
                  <span style={{ color: level > 0 ? color : 'rgba(255,255,255,0.25)' }}>
                    {hasHabitIcon(key) ? (
                      <HabitIcon habitKey={key} className="h-5 w-5" />
                    ) : (
                      <span className="text-sm font-semibold">{habit.name.charAt(0)}</span>
                    )}
                  </span>
                </Ring>
                {level > 0 && (
                  <span
                    className="absolute -bottom-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#0C0C0C] px-1 text-[9px] font-bold tabular-nums text-[#0C0C0C]"
                    style={{ background: color }}
                  >
                    {level}
                  </span>
                )}
              </div>
              <span className="w-full truncate text-center text-[10px] text-white/45">{habit.name}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
