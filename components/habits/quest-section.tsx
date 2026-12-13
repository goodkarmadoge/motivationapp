'use client'

import { useEffect, useState } from 'react'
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

/** How long a just-ticked quest stays under To-dos, celebrating, before it folds away (matches .quest-leave). */
const LEAVE_MS = 1150

interface QuestSectionProps {
  title: string
  time: TimeOfDay
  quests: Habit[]
  completions: DayCompletions
  /** Extra XP (Sworn Foe, Home Ground, mastery) a quest earns today. */
  bonusFor?: (habit: Habit) => number
  /** Days in a row each quest has been done. */
  streakFor?: (habit: Habit) => number
  /** Show only quests still to do, or only those done. */
  filter?: 'todo' | 'done'
  onChange: (habit: Habit, entry: QuestEntry) => void
  onEdit: (habit: Habit) => void
  onRemove: (habit: Habit) => void
  /** Stagger offset so cards animate in order down the page. */
  indexOffset?: number
}

/** A time-of-day block of quests (Morning, Afternoon, Evening). */
export function QuestSection({ title, time, quests, completions, bonusFor, streakFor, filter, onChange, onEdit, onRemove, indexOffset = 0 }: QuestSectionProps) {
  const required = quests.filter((q) => !q.optional)
  const done = required.filter((q) => entryFor(completions, q.id).done).length
  const complete = required.length > 0 && done === required.length
  // Quests ticked under To-dos linger while they celebrate, then fold away.
  const [leaving, setLeaving] = useState<string[]>([])
  const [flare, setFlare] = useState(0)
  const [wasComplete, setWasComplete] = useState(complete)
  if (complete !== wasComplete) {
    setWasComplete(complete)
    if (complete) setFlare((f) => f + 1)
  }
  useEffect(() => {
    if (leaving.length === 0) return
    const t = setTimeout(() => setLeaving([]), LEAVE_MS)
    return () => clearTimeout(t)
  }, [leaving])

  function change(habit: Habit, entry: QuestEntry) {
    if (filter === 'todo' && entry.done && !entryFor(completions, habit.id).done) setLeaving((l) => [...l, habit.id])
    onChange(habit, entry)
  }

  const shown = filter ? quests.filter((q) => leaving.includes(q.id) || entryFor(completions, q.id).done === (filter === 'done')) : quests
  if (shown.length === 0) return null

  return (
    <section className="mb-8">
      <div className="mb-4 flex items-center gap-3 animate-fade-up">
        <h3 className="flex items-center gap-2">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-full"
            style={{ color: TIME_COLORS[time], backgroundColor: alpha(TIME_COLORS[time], 0.12), boxShadow: `inset 0 0 0 1px ${alpha(TIME_COLORS[time], 0.3)}` }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
              <path d={TIME_ICONS[time]} />
            </svg>
          </span>
          <span className="font-mono text-[12px] font-bold uppercase tracking-[0.22em] text-white/70">{title}</span>
        </h3>
        <span className="relative h-px flex-1" style={{ background: `linear-gradient(to right, ${alpha(TIME_COLORS[time], 0.35)}, transparent)` }}>
          {flare > 0 && (
            <span
              key={flare}
              className="section-flare absolute inset-x-0 -top-px h-[3px] rounded-full"
              style={{ background: `linear-gradient(to right, ${TIME_COLORS[time]}, transparent)`, boxShadow: `0 0 10px ${TIME_COLORS[time]}` }}
              aria-hidden="true"
            />
          )}
        </span>
        <p className="font-mono text-[12px] font-bold tabular-nums" style={{ color: done === required.length && required.length > 0 ? TIME_COLORS[time] : 'rgba(255,255,255,0.4)' }}>
          {done}<span className="text-white/25"> / {required.length}</span>
        </p>
      </div>
      <div className="flex flex-col">
        {shown.map((habit, i) => (
          // A wrapper per card, so a leaving card folds its gap away with it.
          <div key={habit.id} className={leaving.includes(habit.id) ? 'quest-leave pb-3' : 'pb-3'}>
            <QuestCard
              habit={habit}
              entry={entryFor(completions, habit.id)}
              bonus={bonusFor?.(habit) ?? 0}
              streak={streakFor?.(habit) ?? 0}
              onChange={(entry) => change(habit, entry)}
              onEdit={() => onEdit(habit)}
              onRemove={() => onRemove(habit)}
              index={indexOffset + i}
            />
          </div>
        ))}
      </div>
    </section>
  )
}
