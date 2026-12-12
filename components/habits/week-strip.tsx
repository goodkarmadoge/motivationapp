'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Bar } from '@/components/ui/bar'
import { addDays, dayTarget, requiredHabitsOn } from '@/lib/game'
import { RING_COLORS } from '@/lib/palette'
import { cn } from '@/lib/utils'
import type { Game } from '@/components/game/use-game'

const LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

interface WeekStripProps {
  game: Game
  selectedDate: string
  today: string
}

/** The last seven days as small bars. A tick means the day met the bar; tap a day to open it. */
export function WeekStrip({ game, selectedDate, today }: WeekStripProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))

  function open(date: string) {
    const params = new URLSearchParams(searchParams)
    if (date === today) params.delete('date')
    else params.set('date', date)
    router.push(`?${params.toString()}`)
  }

  return (
    <div className="mb-6 flex justify-between animate-fade-up">
      {days.map((date) => {
        const total = requiredHabitsOn(game.habits, date).length
        const shownDone = game.summaries[date]?.done ?? 0
        const target = dayTarget(total, false)
        const counts = total > 0 && shownDone >= target
        const selected = date === selectedDate
        const dow = new Date(date + 'T12:00:00Z').getUTCDay()
        return (
          <button
            key={date}
            type="button"
            onClick={() => open(date)}
            aria-label={`${date}: ${shownDone} of ${total} quests`}
            aria-current={selected ? 'date' : undefined}
            className={cn(
              'flex flex-col items-center gap-1.5 rounded-2xl px-1.5 py-2 transition-colors',
              selected ? 'bg-white/[0.07]' : 'hover:bg-white/[0.04]'
            )}
          >
            <span className={cn('text-[10px] font-semibold', selected ? 'text-white/85' : 'text-white/30')}>
              {LETTERS[dow]}
            </span>
            <span className="flex h-3 items-center" aria-hidden="true">
              {counts && (
                <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none" stroke={RING_COLORS.quests} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 13l4 4L19 7" />
                </svg>
              )}
            </span>
            <Bar value={total > 0 ? shownDone / total : 0} color={RING_COLORS.quests} height={5} className="w-7" />
            <span className={cn('text-[10px] tabular-nums', selected ? 'text-white/70' : 'text-white/25')}>
              {Number(date.slice(8))}
            </span>
          </button>
        )
      })}
    </div>
  )
}
