'use client'

import { useState, useSyncExternalStore } from 'react'
import { QuestSection } from './quest-section'
import { CreateHabitModal } from './create-habit-modal'
import { GarminBanner } from './garmin-banner'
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

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" className="w-4.5 h-4.5">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

interface HabitsTabProps {
  game: Game
  log: DailyLog
  today: string
  onLogChange: (log: DailyLog) => void
  isDemo?: boolean
}

type ModalState = { mode: 'create' } | { mode: 'edit'; habit: Habit } | null

const SECTIONS: { key: TimeOfDay; title: string }[] = [
  { key: 'morning', title: 'Morning' },
  { key: 'afternoon', title: 'Afternoon' },
  { key: 'evening', title: 'Evening' },
]

export function HabitsTab({ game, log, today, onLogChange, isDemo }: HabitsTabProps) {
  const [modal, setModal] = useState<ModalState>(null)
  const [error, setError] = useState<string | null>(null)
  const { quests, completions } = game

  const total = quests.filter((q) => !q.optional).length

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
        <div className="mb-5 animate-fade-up flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-white/88">{greeting}</h2>
            {total === 0 && <p className="mt-1 text-sm text-white/35">Create a habit to start.</p>}
          </div>
          <button
            type="button"
            onClick={() => setModal({ mode: 'create' })}
            aria-label="Create habit"
            title="Create habit"
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full border border-[#C8A96E]/30 bg-[#C8A96E]/[0.12] text-[#E3CB92] transition-all hover:bg-[#C8A96E]/20 active:scale-95"
          >
            <PlusIcon />
          </button>
        </div>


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
