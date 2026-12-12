'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { questXp } from '@/lib/game'
import { HabitIcon, hasHabitIcon } from '@/components/ui/habit-icons'
import { alpha, habitColor } from '@/lib/palette'
import { questArt } from '@/lib/quest-art'
import type { Habit, QuestEntry } from '@/types/game'

interface QuestCardProps {
  habit: Habit
  entry: QuestEntry
  onChange: (entry: QuestEntry) => void
  onEdit: () => void
  onRemove: () => void
  bonus?: number
  /** Days in a row this quest has been done. */
  streak?: number
  index?: number
}

const MENU_ITEM = 'w-full px-4 py-2.5 text-left text-xs transition-colors'
const COUNT_MAX = 3
const TIME_LABEL = { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening' } as const

function Flame({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2c1.2 4 6 6.2 6 11.5a6 6 0 01-12 0c0-2 .8-3.5 2-4.6.3 1.7 1.2 2.8 2.4 3.4C9.8 8.6 10.4 5 12 2z" />
    </svg>
  )
}

/** One daily quest as a wide card: tap to complete, pick a count, or edit from the menu. */
export function QuestCard({ habit, entry, onChange, onEdit, onRemove, bonus = 0, streak = 0, index = 0 }: QuestCardProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const done = entry.done
  const isCount = habit.type === 'count'
  const xp = questXp(habit, done ? entry.count : null, bonus)
  const color = habitColor(habit)
  const iconKey = habit.icon_key ?? ''
  const art = questArt(habit)
  const progress = isCount ? (done ? entry.count ?? 1 : 0) / COUNT_MAX : done ? 1 : 0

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
        'relative min-h-[118px] cursor-pointer select-none overflow-hidden rounded-xl border-[1.5px] px-4 pb-4 pt-3 animate-fade-up',
        'transition-all duration-200 active:translate-x-px active:translate-y-px',
      )}
      style={{
        animationDelay: `${index * 45}ms`,
        borderColor: done ? alpha(color, 0.55) : 'rgba(255,255,255,0.14)',
        background: `linear-gradient(100deg, #161412 35%, ${alpha(color, done ? 0.34 : 0.16)} 100%)`,
        boxShadow: done ? `3px 3px 0 ${alpha(color, 0.35)}` : '3px 3px 0 rgba(255,255,255,0.06)',
      }}
    >
      {/* The quest's art: a painted scene at the right, faded into the card; else its icon, large and faint. */}
      {art ? (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={art}
            alt=""
            loading="lazy"
            decoding="async"
            className={cn('absolute inset-y-0 right-0 h-full w-[78%] object-cover object-right transition-[opacity,filter] duration-300', done ? 'opacity-90' : 'opacity-60 saturate-[0.8]')}
          />
          <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, #161412 22%, rgba(22,20,18,0.85) 45%, rgba(22,20,18,0.25) 78%, rgba(22,20,18,0.1) 100%)' }} />
          <div className="absolute inset-0" style={{ background: `linear-gradient(0deg, ${alpha(color, done ? 0.28 : 0.1)}, transparent 60%)` }} />
        </div>
      ) : (
        <div className="pointer-events-none absolute -right-3 top-1/2 -translate-y-1/2" style={{ color: alpha(color, done ? 0.4 : 0.22) }} aria-hidden="true">
          {hasHabitIcon(iconKey) ? (
            <HabitIcon habitKey={iconKey} className="h-28 w-28" />
          ) : (
            <span className="rpg-title block text-[7rem] leading-none !text-current">{habit.name.trim().charAt(0).toUpperCase()}</span>
          )}
        </div>
      )}

      <div className="relative flex items-center justify-between">
        <span
          className={cn(
            'flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-bold tabular-nums',
            streak > 0 ? 'border-[#FF6B1A]/60 bg-[#FF6B1A]/15 text-[#FF8A3D]' : 'border-white/15 text-white/35',
          )}
          title={`${streak} days in a row`}
        >
          <Flame className="h-3 w-3" />
          {streak}d
        </span>
        <div className="relative" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            aria-label={`Options for ${habit.name}`}
            onClick={() => setMenuOpen((o) => !o)}
            className="rounded-md px-1.5 py-0.5 text-sm leading-none text-white/35 transition-colors hover:bg-white/10 hover:text-white/70"
          >
            •••
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-full z-20 mt-1 min-w-[96px] overflow-hidden rounded-lg border border-white/15 bg-[#1B1815] shadow-xl">
              <button type="button" onClick={() => { setMenuOpen(false); onEdit() }} className={cn(MENU_ITEM, 'text-white/70 hover:bg-white/10')}>
                Edit
              </button>
              <button type="button" onClick={() => { setMenuOpen(false); onRemove() }} className={cn(MENU_ITEM, 'text-rose-400 hover:bg-white/[0.06]')}>
                Remove
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="relative mt-2 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h4 className={cn('rpg-title text-[1.35rem] leading-tight [text-shadow:0_1px_8px_rgba(0,0,0,0.8)]', done && '!text-white')}>{habit.name}</h4>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] font-semibold text-white/55">
            <span>{habit.optional ? 'Optional' : TIME_LABEL[habit.time_of_day]}</span>
            <span className="text-white/20">|</span>
            <span className="tabular-nums" style={done ? { color } : undefined}>
              {done ? `+${xp}` : xp} XP
              {bonus > 0 && <span className="ml-0.5" title={`Includes +${bonus} bonus XP`}>★</span>}
            </span>
            {isCount && (
              <>
                <span className="text-white/20">|</span>
                <span className="tabular-nums">{done ? entry.count ?? 1 : 0} / {COUNT_MAX}</span>
              </>
            )}
          </p>
          {isCount && done && (
            <div className="mt-2.5 flex gap-1.5 animate-fade-in" onClick={(e) => e.stopPropagation()}>
              {Array.from({ length: COUNT_MAX }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  aria-label={`${n} for ${habit.name}`}
                  onClick={() => onChange({ done: true, count: n })}
                  className="h-7 w-8 rounded-md border text-xs font-bold transition-all active:scale-95"
                  style={
                    entry.count === n
                      ? { backgroundColor: color, borderColor: color, color: '#0B0A09' }
                      : { borderColor: 'rgba(255,255,255,0.18)', color: 'rgba(255,255,255,0.55)' }
                  }
                >
                  {n}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* The check box. */}
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border-[1.5px] transition-all duration-200"
          style={{
            backgroundColor: done ? '#F3EAD8' : 'rgba(243,234,216,0.08)',
            borderColor: done ? '#F3EAD8' : 'rgba(243,234,216,0.35)',
            boxShadow: '2px 2px 0 rgba(0,0,0,0.45)',
          }}
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke={done ? '#0B0A09' : 'rgba(243,234,216,0.35)'} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className={cn('h-5 w-5', done && 'check-draw')}>
            <path d="M5 13l4 4L19 7" />
          </svg>
        </span>
      </div>

      {/* Progress along the foot of the card. */}
      <div className="absolute inset-x-0 bottom-0 h-[3px] bg-white/[0.05]" aria-hidden="true">
        <div className="h-full transition-all duration-500" style={{ width: `${progress * 100}%`, backgroundColor: color }} />
      </div>
    </div>
  )
}
