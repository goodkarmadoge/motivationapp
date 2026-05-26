'use client'

import { ALL_HABITS } from '@/lib/habits'
import { HabitIcon } from '@/components/ui/habit-icons'
import type { DailyLog } from '@/types/habit'
import type { TimeRange } from './time-range-picker'

interface HabitFrequencySectionProps {
  logs: DailyLog[]
  range: TimeRange
}

const RANGE_LABEL: Record<TimeRange, string> = {
  week: '7 days',
  month: '30 days',
  quarter: '90 days',
  year: '365 days',
}

const RANGE_DAYS: Record<TimeRange, number> = {
  week: 7,
  month: 30,
  quarter: 90,
  year: 365,
}

export function HabitFrequencySection({ logs, range }: HabitFrequencySectionProps) {
  const totalDays = RANGE_DAYS[range]
  const label = RANGE_LABEL[range]

  const frequencies = ALL_HABITS.map((habit) => {
    const count = logs.filter((l) => !!(l[habit.key as keyof DailyLog])).length
    const pct = totalDays > 0 ? Math.round((count / Math.max(logs.length, 1)) * 100) : 0
    return { habit, count, pct }
  }).sort((a, b) => b.count - a.count)

  const maxCount = frequencies[0]?.count ?? 1

  return (
    <section className="mb-8">
      <div className="mb-4 animate-fade-up">
        <h2 className="text-[1.05rem] font-semibold tracking-tight text-white/88 leading-tight">
          Habit Totals
        </h2>
        <p className="text-white/35 mt-1 text-sm">
          Times completed in the past {label}
        </p>
      </div>

      <div className="space-y-2">
        {frequencies.map(({ habit, count, pct }, i) => {
          const isHighlight = count > 0 && count === maxCount
          const barWidth = maxCount > 0 ? (count / maxCount) * 100 : 0

          return (
            <div
              key={habit.key}
              className={`rounded-xl border px-3.5 py-3 transition-all duration-300 animate-fade-up ${
                isHighlight
                  ? 'border-[#C8A96E]/25 bg-[#C8A96E]/[0.04]'
                  : count > 0
                  ? 'border-white/[0.08] bg-white/[0.03]'
                  : 'border-white/[0.04] bg-transparent'
              }`}
              style={{ animationDelay: `${i * 30}ms` }}
            >
              <div className="flex items-center gap-2.5 mb-2">
                <HabitIcon
                  habitKey={habit.key}
                  className={`w-4 h-4 shrink-0 ${count > 0 ? (isHighlight ? 'text-[#C8A96E]' : 'text-white/55') : 'text-white/22'}`}
                />
                <span className={`flex-1 text-[12px] font-medium truncate ${count > 0 ? 'text-white/75' : 'text-white/30'}`}>
                  {habit.label}
                </span>
                <div className="flex items-baseline gap-1 shrink-0">
                  <span className={`text-[18px] font-semibold tabular-nums leading-none ${isHighlight ? 'text-[#C8A96E]' : count > 0 ? 'text-white/65' : 'text-white/20'}`}>
                    {count}
                  </span>
                  <span className="text-[10px] text-white/30 font-medium">
                    /{label}
                  </span>
                </div>
              </div>

              {/* Progress bar */}
              <div className="h-[3px] w-full rounded-full bg-white/[0.06] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${isHighlight ? 'bg-[#C8A96E]/70' : 'bg-white/20'}`}
                  style={{ width: `${barWidth}%` }}
                />
              </div>

              {count > 0 && (
                <p className="text-[10px] text-white/25 mt-1.5 text-right tabular-nums">
                  {pct}% of logged days
                </p>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
