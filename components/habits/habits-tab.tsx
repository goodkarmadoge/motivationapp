'use client'

import { useMemo, useState, useSyncExternalStore } from 'react'
import { QuestSection } from './quest-section'
import { CreateHabitModal } from './create-habit-modal'
import { GarminBanner } from './garmin-banner'
import { DayHeader, type QuestFilter } from './day-header'
import { entryFor } from '@/lib/quests'
import { habitStreak, historyWithDay } from '@/lib/character'
import { ProgramCard } from '@/components/game/program-card'
import type { Game } from '@/components/game/use-game'
import type { HabitInput } from '@/app/dashboard/actions'
import type { DailyLog } from '@/types/habit'
import type { Habit, TimeOfDay } from '@/types/game'

const noSubscribe = () => () => {}

function localGreeting(): string {
  const hour = new Date().getHours()
  return hour < 12 ? 'Good morning.' : hour < 17 ? 'Good afternoon.' : 'Good evening.'
}

interface HabitsTabProps {
  game: Game
  log: DailyLog
  today: string
  onLogChange: (log: DailyLog) => void
  isDemo?: boolean
  /** Cards shown under the quest list (bars, summary, Karma, roll, trial). */
  after?: React.ReactNode
  /** The Hero banner, shown under the day heading. */
  banner?: React.ReactNode
}

type ModalState = { mode: 'create' } | { mode: 'edit'; habit: Habit } | null

const SECTIONS: { key: TimeOfDay; title: string }[] = [
  { key: 'morning', title: 'Morning' },
  { key: 'afternoon', title: 'Afternoon' },
  { key: 'evening', title: 'Evening' },
]

export function HabitsTab({ game, log, today, onLogChange, isDemo, after, banner }: HabitsTabProps) {
  const [modal, setModal] = useState<ModalState>(null)
  const [error, setError] = useState<string | null>(null)
  const { quests, completions } = game

  const total = quests.filter((q) => !q.optional).length
  const [filter, setFilter] = useState<QuestFilter>('todo')
  const doneCount = quests.filter((q) => entryFor(completions, q.id).done).length
  const rows = useMemo(
    () => historyWithDay(game.data.history?.completions ?? [], today, game.selectedDate === today ? completions : {}),
    [game.data.history, game.selectedDate, today, completions]
  )
  const streakFor = (habit: Habit) => habitStreak(rows, habit.id, today)

  // The server does not know the user's clock, so the greeting is a
  // neutral one in the server HTML and the local one after hydration.
  const greeting = useSyncExternalStore(noSubscribe, localGreeting, () => 'Hello.')

  async function guard(job: () => Promise<void>) {
    setError(null)
    try {
      await job()
    } catch {
      setError('That change did not save. Try again.')
    }
  }

  function handleSave(input: HabitInput) {
    const target = modal?.mode === 'edit' ? modal.habit : null
    guard(() => (target ? game.editHabit(target, input) : game.addHabit(input)))
  }

  const sections = SECTIONS.map(({ key, title }, i) => ({
    key,
    title,
    list: quests.filter((q) => q.time_of_day === key),
    // Cards animate in order down the page.
    offset: 2 + quests.filter((q) => SECTIONS.findIndex((s) => s.key === q.time_of_day) < i).length,
  }))

  return (
    <>
      <div>
        <DayHeader
          state={game.state}
          trophies={game.data.feats?.trophies.length ?? 0}
          greeting={total === 0 ? 'Create a habit to start.' : greeting}
          todo={quests.length - doneCount}
          done={doneCount}
          filter={filter}
          onFilter={setFilter}
          onCreate={() => setModal({ mode: 'create' })}
          banner={banner}
        />

        {game.mode === 'legacy' && (
          <p className="mb-6 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-4 py-3 text-xs leading-relaxed text-amber-200/80">
            Your XP, streaks and program couldn’t load, so they aren’t being saved right now. Refresh to try again.
            Habit ticks still save.
          </p>
        )}
        {game.offlinePending > 0 && (
          <p role="status" className="mb-6 text-xs text-white/45">
            Saved offline. {game.offlinePending} {game.offlinePending === 1 ? 'tick' : 'ticks'} will sync when you’re back online.
          </p>
        )}
        {(error ?? game.saveError) && (
          <p role="alert" className="mb-6 rounded-xl border border-rose-400/25 bg-rose-400/[0.06] px-4 py-3 text-xs text-rose-300">
            {error ?? game.saveError}
          </p>
        )}

        <ProgramCard state={game.state} onStart={game.startProgram} onAbandon={game.abandonProgram} />

        {sections.map(({ key, title, list, offset: indexOffset }) => (
          <div key={key}>
            <QuestSection
              title={title}
              time={key}
              quests={list}
              completions={completions}
              bonusFor={game.bonusFor}
              streakFor={streakFor}
              filter={filter}
              onChange={game.setEntry}
              onEdit={(habit) => setModal({ mode: 'edit', habit })}
              onRemove={(habit) => guard(() => game.removeHabit(habit))}
              indexOffset={indexOffset}
            />
            {key === 'afternoon' && !isDemo && (
              <div className="mb-8 animate-fade-up">
                <GarminBanner log={log} today={today} onLogChange={onLogChange} />
              </div>
            )}
          </div>
        ))}
        {after}
      </div>

      {modal && (
        <CreateHabitModal
          habit={
            modal.mode === 'edit'
              ? { name: modal.habit.name, timeOfDay: modal.habit.time_of_day, type: modal.habit.type }
              : undefined
          }
          onSave={handleSave}
          onClose={() => setModal(null)}
        />
      )}
    </>
  )
}
