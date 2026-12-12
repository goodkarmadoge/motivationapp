'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { questXp } from '@/lib/game'
import { HabitIcon, hasHabitIcon } from '@/components/ui/habit-icons'
import { alpha, habitColor } from '@/lib/palette'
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

  const color = habitColor(habit)
  const iconKey = habit.icon_key ?? ''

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
        'min-h-[156px] rounded-3xl p-4 cursor-pointer select-none',
        'active:scale-[0.97] transition-all duration-300 border animate-fade-up',
        !done && 'hover:bg-white/[0.05]'
      )}
      style={{
        animationDelay: `${index * 55}ms`,
        borderColor: done ? alpha(color, 0.4) : 'rgba(255,255,255,0.06)',
        background: done
          ? `linear-gradient(145deg, ${alpha(color, 0.26)} 0%, ${alpha(color, 0.08)} 70%)`
          : 'rgba(255,255,255,0.03)',
        boxShadow: done ? `0 8px 28px -10px ${alpha(color, 0.45)}` : undefined,
      }}
    >
      <div className="absolute top-2.5 left-2.5" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          aria-label={`Options for ${habit.name}`}
          onClick={() => setMenuOpen((o) => !o)}
          className="p-1 rounded-md hover:bg-white/[0.1] transition-colors text-white/25 hover:text-white/60"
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

      <div
        className="absolute top-3 right-3 flex h-6 w-6 items-center justify-center rounded-full border transition-all duration-300"
        style={{ borderColor: done ? color : 'rgba(255,255,255,0.18)', backgroundColor: done ? color : 'transparent' }}
        aria-hidden="true"
      >
        {done && (
          <svg viewBox="0 0 24 24" fill="none" stroke="#0C0C0C" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5 check-draw">
            <path d="M5 13l4 4L19 7" />
          </svg>
        )}
      </div>

      <div
        className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl transition-all duration-300"
        style={{ backgroundColor: done ? color : alpha(color, 0.14), color: done ? '#0C0C0C' : color }}
      >
        {hasHabitIcon(iconKey) ? (
          <HabitIcon habitKey={iconKey} className="w-6 h-6" />
        ) : (
          <span className="text-lg font-bold">{habit.name.trim().charAt(0).toUpperCase()}</span>
        )}
      </div>

      <span className={cn('text-[13px] font-semibold leading-tight transition-colors duration-300 px-2', done ? 'text-white/95' : 'text-white/70')}>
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
              className="w-8 h-7 rounded-lg text-xs font-semibold transition-all active:scale-95"
              style={
                entry.count === n
                  ? { backgroundColor: color, color: '#0C0C0C' }
                  : { backgroundColor: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.45)' }
              }
            >
              {n}
            </button>
          ))}
        </div>
      )}

      <p
        className="mt-3 rounded-full px-2.5 py-0.5 text-[10px] uppercase tracking-widest font-semibold tabular-nums transition-colors duration-300"
        style={done ? { color, backgroundColor: alpha(color, 0.14) } : { color: 'rgba(255,255,255,0.3)' }}
      >
        {done ? `+${xp} XP` : `${xp} XP`}
        {bonus > 0 && (
          <span className="ml-1" title={`Includes +${bonus} bonus XP`} aria-label={`including ${bonus} bonus`}>
            ★
          </span>
        )}
      </p>
      {habit.optional && (
        <p className="mt-1 text-[9px] uppercase tracking-widest text-white/30">Optional</p>
      )}
    </div>
  )
}
