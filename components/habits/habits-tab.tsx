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
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5">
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

  const required = quests.filter((q) => !q.optional)
  const total = required.length
  const done = required.filter((q) => completions[q.id]?.done).length
  const pct = total > 0 ? done / total : 0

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
        <div className="mb-6 pt-1 animate-fade-up flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[1.65rem] font-semibold tracking-tight text-white/88 leading-tight">{greeting}</h2>
            <p className="text-white/35 mt-1.5 text-sm">
              {total === 0
                ? 'No quests yet. Create a habit to start.'
                : done === 0
                ? `${total} quests today. None done yet.`
                : done === total
                ? `All ${total} quests complete.`
                : `${done} of ${total} quests complete.`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModal({ mode: 'create' })}
            className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.05] border border-white/[0.08] text-white/55 hover:bg-white/[0.1] hover:text-white/80 hover:border-white/[0.15] active:scale-[0.97] transition-all text-xs font-semibold mt-1"
          >
            <PlusIcon />
            Create Habit
          </button>
        </div>

        <div className="h-px w-full bg-white/[0.06] rounded-full mb-6 overflow-hidden animate-fade-up" style={{ animationDelay: '60ms' }}>
          <div
            className="h-full rounded-full transition-all duration-700 ease-out"
            style={{ width: `${pct * 100}%`, backgroundColor: pct >= 1 ? '#C8A96E' : 'rgba(255,255,255,0.3)' }}
          />
        </div>

        {game.mode === 'legacy' && (
          <p className="mb-6 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-4 py-3 text-xs leading-relaxed text-amber-200/80">
            XP, streaks and programs are not being saved yet. Run <code>supabase/migrations/004_game_loop.sql</code> in
            Supabase to turn them on. Habit ticks still save as before.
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
