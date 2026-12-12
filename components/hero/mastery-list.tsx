'use client'

import { HabitIcon, hasHabitIcon } from '@/components/ui/habit-icons'
import { Bar } from '@/components/ui/bar'
import { MASTERY_THRESHOLDS } from '@/lib/character'
import { habitColor } from '@/lib/palette'
import type { Character } from '@/components/game/use-character'

/** Mastery per habit: the bar fills toward the next level; the number is the level. */
export function MasteryList({ character }: { character: Character }) {
  return (
    <section className="mb-5 rpg-card p-4">
      <div className="flex items-baseline justify-between px-1">
        <h3 className="rpg-label">Mastery</h3>
        <span className="text-[10px] text-white/30">M5 · +1 XP</span>
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
        {character.mastery.map(({ habit, total, level, toNext }) => {
          const color = habitColor(habit)
          const floor = level === 0 ? 0 : MASTERY_THRESHOLDS[level - 1]
          const pct = toNext === null ? 1 : (total - floor) / (total - floor + toNext)
          const key = habit.icon_key ?? ''
          return (
            <li key={habit.id} className="flex items-center gap-2.5" title={`${habit.name}: ${total} done`}>
              <span className="shrink-0" style={{ color: level > 0 ? color : 'rgba(255,255,255,0.25)' }} aria-hidden="true">
                {hasHabitIcon(key) ? (
                  <HabitIcon habitKey={key} className="h-5 w-5" />
                ) : (
                  <span className="text-sm font-semibold">{habit.name.charAt(0)}</span>
                )}
              </span>
              <div className="min-w-0 flex-1">
                <span className="block truncate text-[11px] text-white/55">{habit.name}</span>
                <Bar value={pct} color={color} height={4} className="mt-1" label={`${habit.name}: mastery ${level}, ${total} done`} />
              </div>
              <span className="w-5 shrink-0 text-right font-display text-sm font-black tabular-nums" style={{ color: level > 0 ? color : 'rgba(255,255,255,0.2)' }}>
                {level}
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
