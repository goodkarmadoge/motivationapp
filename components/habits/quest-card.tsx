'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { questXp } from '@/lib/game'
import { HabitIcon } from '@/components/ui/habit-icons'
import type { Habit, QuestEntry } from '@/types/game'

interface QuestCardProps {
  habit: Habit
  entry: QuestEntry
  onChange: (entry: QuestEntry) => void
  onEdit: () => void
  onRemove: () => void
  bonus?: number
  index?: number
}

function DotsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
      <circle cx="12" cy="5" r="1.5" />
      <circle cx="12" cy="12" r="1.5" />
      <circle cx="12" cy="19" r="1.5" />
    </svg>
  )
}

const MENU_ITEM = 'w-full px-4 py-2.5 text-left text-xs transition-colors'

/** One daily quest: tap to complete, pick a count, or edit it from the menu. */
export function QuestCard({ habit, entry, onChange, onEdit, onRemove, bonus = 0, index = 0 }: QuestCardProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const done = entry.done
  const isCount = habit.type === 'count'
  const xp = questXp(habit, done ? entry.count : null, bonus)

  function toggle() {
    if (menuOpen) return setMenuOpen(false)
    onChange(done ? { done: false, count: null } : { done: true, count: isCount ? 1 : null })
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={done}
      aria-label={habit.name}
      onClick={toggle}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          toggle()
        }
      }}
      className={cn(
        'relative flex flex-col items-center justify-center text-center',
        'min-h-[148px] rounded-2xl p-4 cursor-pointer select-none',
        'active:scale-[0.97] transition-all duration-200 border animate-fade-up',
        done
          ? 'border-[#C8A96E]/25 shadow-[0_0_24px_rgba(200,169,110,0.07)]'
          : 'border-white/[0.06] hover:border-white/[0.12] hover:bg-white/[0.03]'
      )}
      style={{
        animationDelay: `${index * 55}ms`,
        backgroundColor: done ? 'rgba(200,169,110,0.07)' : 'rgba(255,255,255,0.03)',
      }}
    >
      <div className="absolute top-2.5 left-2.5" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          aria-label={`Options for ${habit.name}`}
          onClick={() => setMenuOpen((o) => !o)}
          className="p-1 rounded-md hover:bg-white/[0.1] transition-colors text-white/20 hover:text-white/50"
        >
          <DotsIcon />
        </button>
        {menuOpen && (
          <div className="absolute top-full left-0 mt-1 bg-[#1c1c1c] border border-white/[0.1] rounded-xl overflow-hidden z-20 min-w-[96px] shadow-xl">
            <button
              type="button"
              onClick={() => { setMenuOpen(false); onEdit() }}
              className={cn(MENU_ITEM, 'text-white/60 hover:bg-white/[0.08] hover:text-white/90')}
            >
              Edit
            </button>
            <button
              type="button"
              onClick={() => { setMenuOpen(false); onRemove() }}
              className={cn(MENU_ITEM, 'text-rose-400 hover:bg-white/[0.06]')}
            >
              Remove
            </button>
          </div>
        )}
      </div>

      {done && (
        <div className="absolute top-3 right-3 animate-scale-in">
          <div className="w-5 h-5 rounded bg-[#C8A96E]/15 border border-[#C8A96E]/35 flex items-center justify-center">
            <svg viewBox="0 0 24 24" fill="none" stroke="#C8A96E" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="w-3 h-3 check-draw">
              <path d="M5 13l4 4L19 7" />
            </svg>
          </div>
        </div>
      )}

      <HabitIcon
        habitKey={habit.icon_key ?? ''}
        className={cn('w-7 h-7 mb-3 transition-colors duration-300', done ? 'text-[#C8A96E]' : 'text-white/35')}
      />

      <span className={cn('text-[13px] font-medium leading-tight transition-colors duration-300 px-2', done ? 'text-white/85' : 'text-white/55')}>
        {habit.name}
      </span>

      {isCount && done && (
        <div className="mt-3 flex gap-1.5 animate-fade-in" onClick={(e) => e.stopPropagation()}>
          {[1, 2, 3].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`${n} for ${habit.name}`}
              onClick={() => onChange({ done: true, count: n })}
              className={cn(
                'w-8 h-7 rounded text-xs font-semibold transition-all active:scale-95',
                entry.count === n
                  ? 'bg-[#C8A96E] text-[#0C0C0C]'
                  : 'bg-white/[0.06] text-white/35 hover:bg-white/[0.1] hover:text-white/60'
              )}
            >
              {n}
            </button>
          ))}
        </div>
      )}

      <p className={cn('mt-3 text-[10px] uppercase tracking-widest font-semibold tabular-nums transition-colors duration-300', done ? 'text-[#C8A96E]/70' : 'text-white/18')}>
        {done ? `+${xp} XP` : `${xp} XP`}
        {bonus > 0 && <span className="ml-1 normal-case tracking-normal text-[#C8A96E]/60">(+{bonus} bonus)</span>}
      </p>
      {habit.optional && (
        <p className="mt-1 text-[9px] uppercase tracking-widest text-white/25">Optional · no streak</p>
      )}
    </div>
  )
}
