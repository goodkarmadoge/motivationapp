'use client'

import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Segmented } from '@/components/ui/segmented'
import type { GameState } from '@/types/game'

export type QuestFilter = 'todo' | 'done'

interface DayHeaderProps {
  state: GameState
  trophies: number
  greeting: string
  todo: number
  done: number
  filter: QuestFilter
  onFilter: (f: QuestFilter) => void
  onCreate: () => void
  /** Shown between the day line and the to-do / done tabs. */
  banner?: ReactNode
}

function Chip({ children, hot, label }: { children: ReactNode; hot?: boolean; label: string }) {
  return (
    <span
      title={label}
      aria-label={label}
      className={cn(
        'flex items-center gap-1.5 rounded-lg border-[1.5px] px-2.5 py-1 text-[13px] font-bold tabular-nums',
        hot ? 'border-[#FF6B1A] bg-[#FF6B1A]/15 text-[#FF8A3D]' : 'border-white/20 text-white/80',
      )}
    >
      {children}
    </span>
  )
}

const icon = 'h-3.5 w-3.5'

/** Top of Quests: streak, trophies and XP chips, the day of the run, and the to-do / done filter. */
export function DayHeader({ state, trophies, greeting, todo, done, filter, onFilter, onCreate, banner }: DayHeaderProps) {
  const program = state.program
  const day = program ? program.day : state.currentStreak
  const of = program ? program.length : 66
  const line = program
    ? state.todayCounts
      ? 'Today counts. Keep going.'
      : `${Math.max(state.todayTarget - state.todayDone, 0)} more to make today count.`
    : greeting

  return (
    <header className="mb-6 animate-fade-up">
      <div className="flex flex-wrap gap-2">
        <Chip hot={state.currentStreak > 0} label={`${state.currentStreak}-day streak`}>
          <svg viewBox="0 0 24 24" fill="currentColor" className={icon} aria-hidden="true">
            <path d="M12 2c1.2 4 6 6.2 6 11.5a6 6 0 01-12 0c0-2 .8-3.5 2-4.6.3 1.7 1.2 2.8 2.4 3.4C9.8 8.6 10.4 5 12 2z" />
          </svg>
          {state.currentStreak}
        </Chip>
        <Chip label={`${trophies} trophies`}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={icon} aria-hidden="true">
            <path d="M8 4h8v5a4 4 0 01-8 0V4zM8 6H5a3 3 0 003 4M16 6h3a3 3 0 01-3 4M12 13v4M8 20h8" />
          </svg>
          {trophies}
        </Chip>
        <Chip label={`${state.totalXp} XP in all`}>
          <svg viewBox="0 0 24 24" fill="#FF6B1A" className={icon} aria-hidden="true">
            <path d="M12 2l2.4 7.2H22l-6 4.6 2.3 7.2L12 16.6 5.7 21l2.3-7.2-6-4.6h7.6z" />
          </svg>
          {state.totalXp.toLocaleString()}
        </Chip>
      </div>

      <h2 className="rpg-title mt-4 flex items-baseline gap-2 text-[3.25rem] leading-none">
        DAY {day}
        <span className="text-xl font-bold text-white/35">/ {of}</span>
      </h2>
      <p className="mt-2 text-[15px] font-semibold text-white/70">{line}</p>
      {banner && <div className="mt-4">{banner}</div>}

      <div className="mt-4 flex items-center justify-between gap-3">
        <Segmented
          label="Show quests"
          value={filter}
          onChange={onFilter}
          options={[
            { value: 'todo', label: <>To-dos <span className="opacity-60">{todo}</span></> },
            { value: 'done', label: <>Done <span className="opacity-60">{done}</span></> },
          ]}
        />
        <button
          type="button"
          onClick={onCreate}
          aria-label="Create habit"
          title="Create habit"
          className="flex h-10 w-10 items-center justify-center rounded-lg border-[1.5px] border-white/30 text-[#F3EAD8] shadow-[2px_2px_0_rgba(255,255,255,0.12)] transition-all hover:border-white/60 active:translate-x-px active:translate-y-px"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" className="h-5 w-5" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>
    </header>
  )
}
