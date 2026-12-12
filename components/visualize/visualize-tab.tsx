'use client'

import { useEffect, useState } from 'react'
import { TimeRangePicker, getRangeStartDate } from './time-range-picker'
import { HabitFrequencySection } from './habit-frequency-section'
import { PillarChart } from './pillar-chart'
import { HabitHeatmap } from './habit-heatmap'
import { DataTable } from './data-table'
import { AiInsightCard } from './ai-insight-card'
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
      {seasons}
      <div className="flex items-center justify-between mb-6 animate-fade-up">
        <p className="text-[10px] uppercase tracking-[0.2em] font-semibold text-white/40">
          Trend window
        </p>
        <TimeRangePicker value={range} onChange={setRange} />
      </div>

      {loading ? (
        <div className="space-y-4 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 bg-white/[0.04] rounded-2xl" />
          ))}
        </div>
      ) : (
        <>
          <AiInsightCard today={today} />
          <HabitFrequencySection logs={logs} range={range} />
          <PillarChart logs={logs} />
          <HabitHeatmap logs={allLogs} />
          <DataTable logs={allLogs} onLogsChange={setAllLogs} />
        </>
      )}
    </div>
  )
}
