'use client'

import { addDays } from '@/lib/game'
import { SectionHeading } from '@/components/ui/section-heading'
import type { DailyLog } from '@/types/habit'

interface HabitHeatmapProps {
  logs: DailyLog[]
  today: string
}

const WEEKS = 15
// Empty, then four steps of gold.
const RAMP = ['rgba(200,169,110,0.07)', 'rgba(200,169,110,0.22)', 'rgba(200,169,110,0.42)', 'rgba(200,169,110,0.68)', '#C8A96E']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEKDAYS = ['M', '', 'W', '', 'F', '', '']

function step(log: DailyLog | undefined): number {
  if (!log || !log.daily_score || !log.max_possible_score) return 0
  const pct = log.daily_score / log.max_possible_score
  return pct >= 0.8 ? 4 : pct >= 0.6 ? 3 : pct >= 0.4 ? 2 : 1
}

/** Monday-first weekday index (0 = Monday) of a YYYY-MM-DD day. */
function weekday(iso: string): number {
  return (new Date(iso + 'T12:00:00').getDay() + 6) % 7
}

/** Calendar of daily score: one column per week, Monday at the top. */
export function HabitHeatmap({ logs, today }: HabitHeatmapProps) {
  const byDate = new Map(logs.map((l) => [l.log_date, l]))
  const start = addDays(today, -(weekday(today) + (WEEKS - 1) * 7))

  const weeks = Array.from({ length: WEEKS }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)),
  )
  const logged = weeks.flat().filter((d) => d <= today && step(byDate.get(d)) > 0).length

  return (
    <section className="mb-8">
      <SectionHeading
        title="The long view"
        hint={`${logged} days logged in ${WEEKS} weeks`}
      />
      <div className="journal-card p-4 animate-fade-up">
        <div className="flex gap-1.5">
          {/* Weekday letters */}
          <div className="grid shrink-0 gap-[3px] pt-4" style={{ gridTemplateRows: 'repeat(7, 1fr)' }}>
            {WEEKDAYS.map((l, i) => (
              <span key={i} className="flex items-center font-serif text-[9px] text-white/30">{l}</span>
            ))}
          </div>
          <div className="grid flex-1 gap-[3px]" style={{ gridTemplateColumns: `repeat(${WEEKS}, 1fr)` }}>
            {weeks.map((days, w) => {
              const first = days[0]
              const month = (i: number) => weeks[i]?.[0].slice(5, 7)
              // Label a week that starts a month; the first column only if its month runs on.
              const newMonth = w === 0 ? month(1) === month(0) : month(w) !== month(w - 1)
              return (
                <div key={first} className="grid gap-[3px]" style={{ gridTemplateRows: 'auto repeat(7, 1fr)' }}>
                  <span className="h-4 font-serif text-[9px] leading-4 text-[#E3CB92]/50">
                    {newMonth ? MONTHS[Number(first.slice(5, 7)) - 1] : ''}
                  </span>
                  {days.map((d) => {
                    const log = byDate.get(d)
                    const future = d > today
                    return (
                      <div
                        key={d}
                        title={future ? undefined : `${d}: ${log ? `${log.daily_score}/${log.max_possible_score}` : 'nothing logged'}`}
                        className="aspect-square w-full rounded-[3px]"
                        style={{
                          backgroundColor: future ? 'transparent' : RAMP[step(log)],
                          boxShadow: d === today ? '0 0 0 1px #F6EBCB' : undefined,
                        }}
                      />
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
        <div className="mt-3 flex items-center justify-end gap-1">
          <span className="mr-1 font-serif text-[10px] italic text-white/35">quiet</span>
          {RAMP.map((c) => (
            <span key={c} className="h-2.5 w-2.5 rounded-[3px]" style={{ backgroundColor: c }} />
          ))}
          <span className="ml-1 font-serif text-[10px] italic text-white/35">full day</span>
        </div>
      </div>
    </section>
  )
}
