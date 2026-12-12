'use client'

import { QuestCard } from './quest-card'
import { entryFor } from '@/lib/quests'
import { TIME_COLORS, alpha } from '@/lib/palette'
import type { DayCompletions, Habit, QuestEntry, TimeOfDay } from '@/types/game'

// Sunrise, full sun, moon.
const TIME_ICONS: Record<TimeOfDay, string> = {
  morning: 'M12 3v2m-6.4.6l1.4 1.4m12.4-1.4L18 7M3 17h18M7 17a5 5 0 0110 0M5 21h14',
  afternoon: 'M12 4V2m0 20v-2m8-8h2M2 12h2m13.7-5.7l1.4-1.4M4.9 19.1l1.4-1.4m11.4 0l1.4 1.4M4.9 4.9l1.4 1.4M16 12a4 4 0 11-8 0 4 4 0 018 0z',
  evening: 'M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z',
}

interface QuestSectionProps {
  title: string
  time: TimeOfDay
  quests: Habit[]
  completions: DayCompletions
  /** Extra XP (Sworn Foe, Home Ground, mastery) a quest earns today. */
  bonusFor?: (habit: Habit) => number
  onChange: (habit: Habit, entry: QuestEntry) => void
  onEdit: (habit: Habit) => void
  onRemove: (habit: Habit) => void
  /** Stagger offset so cards animate in order down the page. */
  indexOffset?: number
}

/** A time-of-day block of quests (Morning, Afternoon, Evening). */
export function QuestSection({ title, time, quests, completions, bonusFor, onChange, onEdit, onRemove, indexOffset = 0 }: QuestSectionProps) {
  if (quests.length === 0) return null
  const required = quests.filter((q) => !q.optional)
  const done = required.filter((q) => entryFor(completions, q.id).done).length

  return (
    <section className="mb-8">
      <div className="flex items-center justify-between mb-4 animate-fade-up">
        <h3
          className="flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em]"
          style={{ color: TIME_COLORS[time], backgroundColor: alpha(TIME_COLORS[time], 0.12) }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
            <path d={TIME_ICONS[time]} />
          </svg>
          {title}
        </h3>
        <p className="text-[11px] font-semibold text-white/35 tabular-nums">
          {done} / {required.length}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {quests.map((habit, i) => (
          <QuestCard
            key={habit.id}
            habit={habit}
            entry={entryFor(completions, habit.id)}
            bonus={bonusFor?.(habit) ?? 0}
            onChange={(entry) => onChange(habit, entry)}
            onEdit={() => onEdit(habit)}
            onRemove={() => onRemove(habit)}
            index={indexOffset + i}
          />
        ))}
      </div>
    </section>
  )
}
