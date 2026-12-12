'use client'

import { useEffect, useState } from 'react'
import { TimeRangePicker, getRangeStartDate } from './time-range-picker'
import { HabitFrequencySection } from './habit-frequency-section'
import { PillarChart } from './pillar-chart'
import { HabitHeatmap } from './habit-heatmap'
import { DataTable } from './data-table'
import { AiInsightCard } from './ai-insight-card'
import { SceneArt } from '@/components/ui/scene-art'
import { getDateRange, getAllLogs } from '@/app/dashboard/actions'
import type { DailyLog } from '@/types/habit'
import type { TimeRange } from './time-range-picker'

interface VisualizeTabProps {
  today: string
  isDemo?: boolean
  /** Season history, shown above the charts. */
  seasons?: React.ReactNode
}

export function VisualizeTab({ today, isDemo, seasons }: VisualizeTabProps) {
  const [range, setRange] = useState<TimeRange>('month')
  const [logs, setLogs] = useState<DailyLog[]>([])
  const [allLogs, setAllLogs] = useState<DailyLog[]>([])
  const [loading, setLoading] = useState(!isDemo)

  useEffect(() => {
    if (isDemo) return
    async function load() {
      setLoading(true)
      const [ranged, all] = await Promise.all([
        getDateRange(getRangeStartDate(range, today), today),
        getAllLogs(),
      ])
      setLogs(ranged)
      setAllLogs(all)
      setLoading(false)
    }
    load()
  }, [range, today, isDemo])

  return (
    <div>
      <header className="relative mb-6 h-28 overflow-hidden rpg-card animate-fade-up">
        <SceneArt scene="chronicle" wide strength={0.8} />
        <div className="absolute bottom-3 left-4">
          <h2 className="rpg-title text-[1.75rem] leading-none">Chronicle</h2>
          <p className="rpg-hint mt-1">Your trail so far, in numbers.</p>
        </div>
      </header>
      {seasons}
      <div className="flex items-center justify-between mb-6 animate-fade-up">
        <p className="rpg-label">
          Trend window
        </p>
        <TimeRangePicker value={range} onChange={setRange} />
      </div>

      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rpg-card h-32" />
          ))}
        </div>
      ) : (
        <>
          <AiInsightCard today={today} />
          <HabitFrequencySection logs={logs} range={range} />
          <PillarChart logs={logs} />
          <HabitHeatmap logs={allLogs} today={today} />
          <DataTable logs={allLogs} onLogsChange={setAllLogs} />
        </>
      )}
    </div>
  )
}
