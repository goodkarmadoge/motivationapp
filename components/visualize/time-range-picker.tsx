'use client'

import { Segmented } from '@/components/ui/segmented'
import { addDays } from '@/lib/game'

export type TimeRange = 'week' | 'month' | 'quarter' | 'year'

interface TimeRangePickerProps {
  value: TimeRange
  onChange: (v: TimeRange) => void
}

const OPTIONS: { value: TimeRange; label: string }[] = [
  { value: 'week', label: '7D' },
  { value: 'month', label: '30D' },
  { value: 'quarter', label: '90D' },
  { value: 'year', label: '1Y' },
]

export function TimeRangePicker({ value, onChange }: TimeRangePickerProps) {
  return <Segmented value={value} options={OPTIONS} onChange={onChange} label="Trend window" />
}

export function getRangeStartDate(range: TimeRange, today: string): string {
  if (range === 'week') return addDays(today, -7)
  if (range === 'month') return addDays(today, -30)
  if (range === 'quarter') return addDays(today, -90)
  return addDays(today, -365)
}
