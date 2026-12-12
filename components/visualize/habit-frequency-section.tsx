'use client'

import { ALL_HABITS } from '@/lib/habits'
import { HabitIcon } from '@/components/ui/habit-icons'
import { Ring } from '@/components/ui/ring'
import { BUILT_IN_DOMAINS } from '@/lib/quests'
import { DOMAIN_COLORS, GOLD } from '@/lib/palette'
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

  const frequencies = ALL_HABITS.map((habit) => ({
    habit,
    count: logs.filter((l) => !!l[habit.key as keyof DailyLog]).length,
  })).sort((a, b) => b.count - a.count)

  return (
    <section className="mb-8">
      <div className="mb-4 flex items-baseline justify-between animate-fade-up">
        <h2 className="text-[1.05rem] font-semibold tracking-tight text-white/88">Habit Totals</h2>
        <span className="text-[11px] text-white/35">last {label}</span>
      </div>

      <ul className="grid grid-cols-3 gap-2">
        {frequencies.map(({ habit, count }, i) => {
          const domain = BUILT_IN_DOMAINS[habit.key]
          const color = domain ? DOMAIN_COLORS[domain] : GOLD
          return (
            <li
              key={habit.key}
              className="flex flex-col items-center gap-2 rounded-2xl border border-white/[0.05] bg-white/[0.025] px-2 py-3.5 animate-fade-up"
              style={{ animationDelay: `${i * 30}ms` }}
            >
              <Ring
                value={count / Math.max(totalDays, 1)}
                color={color}
                size={60}
                stroke={5}
                label={`${habit.label}: ${count} of ${totalDays} days`}
              >
                <span className="text-lg font-semibold tabular-nums leading-none" style={{ color: count > 0 ? color : 'rgba(255,255,255,0.2)' }}>
                  {count}
                </span>
              </Ring>
              <span className="flex w-full items-center justify-center gap-1 text-[10px] text-white/50">
                <HabitIcon habitKey={habit.key} className="h-3 w-3 shrink-0" />
                <span className="truncate">{habit.label}</span>
              </span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
