'use client'

import { QuestCard } from './quest-card'
import { entryFor } from '@/lib/quests'
import type { DayCompletions, Habit, QuestEntry } from '@/types/game'

interface QuestSectionProps {
  title: string
  quests: Habit[]
  completions: DayCompletions
  onChange: (habit: Habit, entry: QuestEntry) => void
  onEdit: (habit: Habit) => void
  onRemove: (habit: Habit) => void
  /** Stagger offset so cards animate in order down the page. */
  indexOffset?: number
}

/** A time-of-day block of quests (Morning, Afternoon, Evening). */
export function QuestSection({ title, quests, completions, onChange, onEdit, onRemove, indexOffset = 0 }: QuestSectionProps) {
  if (quests.length === 0) return null
  const done = quests.filter((q) => entryFor(completions, q.id).done).length

  return (
    <section className="mb-8">
      <div className="flex items-center justify-between mb-4 animate-fade-up">
        <h3 className="text-[10px] font-semibold text-white/28 uppercase tracking-[0.2em]">{title}</h3>
        <p className="text-[10px] text-white/20 tabular-nums">
          {done} / {quests.length}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {quests.map((habit, i) => (
          <QuestCard
            key={habit.id}
            habit={habit}
            entry={entryFor(completions, habit.id)}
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
