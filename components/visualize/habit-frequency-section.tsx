'use client'

import { ALL_HABITS } from '@/lib/habits'
import { HabitIcon } from '@/components/ui/habit-icons'
import { Bar } from '@/components/ui/bar'
import { SectionHeading } from '@/components/ui/section-heading'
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
      <SectionHeading title="Habit totals" hint={`Days done in the last ${label}`} />

      <ul className="rpg-card space-y-2.5 p-4">
        {frequencies.map(({ habit, count }, i) => {
          const domain = BUILT_IN_DOMAINS[habit.key]
          const color = domain ? DOMAIN_COLORS[domain] : GOLD
          return (
            <li key={habit.key} className="animate-fade-up" style={{ animationDelay: `${i * 30}ms` }}>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="flex min-w-0 items-center gap-1.5 text-white/60">
                  <HabitIcon habitKey={habit.key} className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{habit.label}</span>
                </span>
                <span className="shrink-0 font-display text-sm font-black tabular-nums" style={{ color: count > 0 ? color : 'rgba(255,255,255,0.2)' }}>
                  {count}
                  <span className="font-mono text-[10px] font-normal text-white/30">/{totalDays}</span>
                </span>
              </div>
              <Bar value={count / Math.max(totalDays, 1)} color={color} height={5} className="mt-1" label={`${habit.label}: ${count} of ${totalDays} days`} />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
