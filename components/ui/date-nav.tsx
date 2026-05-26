'use client'

import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react'
import { useRouter, useSearchParams } from 'next/navigation'

interface DateNavProps {
  selectedDate: string
  today: string        // device-local today (from DashboardShell)
  serverToday: string  // server UTC today (used only for initial redirect detection)
}

// Safe local-time date arithmetic — avoids UTC-midnight parsing issues
function addDays(dateStr: string, n: number): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const dt = new Date(y, m - 1, d + n)
  return [
    dt.getFullYear(),
    String(dt.getMonth() + 1).padStart(2, '0'),
    String(dt.getDate()).padStart(2, '0'),
  ].join('-')
}

export function DateNav({ selectedDate, today, serverToday }: DateNavProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [showPicker, setShowPicker] = useState(false)

  // Auto-correct: if no explicit date in URL and client today ≠ server UTC today,
  // navigate to the real local date so the right day's data is loaded.
  useEffect(() => {
    const hasExplicitDate = searchParams.get('date')
    if (!hasExplicitDate && today !== serverToday) {
      const params = new URLSearchParams(searchParams)
      params.set('date', today)
      router.replace(`?${params.toString()}`)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today])

  const navigate = (newDate: string) => {
    if (newDate > today) return
    const params = new URLSearchParams(searchParams)
    if (newDate === today) {
      params.delete('date')
    } else {
      params.set('date', newDate)
    }
    const qs = params.toString()
    router.push(qs ? `?${qs}` : '?')
    setShowPicker(false)
  }

  const yesterdayISO = addDays(today, -1)
  const isToday = selectedDate === today
  const isYesterday = selectedDate === yesterdayISO
  const canGoNext = selectedDate < today

  return (
    <div className="flex items-center justify-between gap-2 mb-6 px-1">
      {/* Prev / Next arrows */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => navigate(addDays(selectedDate, -1))}
          className="p-2 hover:bg-white/[0.08] rounded-lg transition-colors"
          title="Previous day"
        >
          <ChevronLeft className="w-4 h-4 text-white/60" />
        </button>
        <button
          onClick={() => canGoNext && navigate(addDays(selectedDate, 1))}
          disabled={!canGoNext}
          className="p-2 hover:bg-white/[0.08] rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          title="Next day"
        >
          <ChevronRight className="w-4 h-4 text-white/60" />
        </button>
      </div>

      {/* Yesterday / Today shortcuts */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => navigate(yesterdayISO)}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            isYesterday ? 'bg-white/[0.12] text-white' : 'hover:bg-white/[0.08] text-white/60'
          }`}
        >
          Yesterday
        </button>
        <button
          onClick={() => navigate(today)}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            isToday ? 'bg-white/[0.12] text-white' : 'hover:bg-white/[0.08] text-white/60'
          }`}
        >
          Today
        </button>
      </div>

      {/* Date picker */}
      <div className="relative">
        <button
          onClick={() => setShowPicker(!showPicker)}
          className="p-2 hover:bg-white/[0.08] rounded-lg transition-colors"
          title="Pick a date"
        >
          <Calendar className="w-4 h-4 text-white/60" />
        </button>
        {showPicker && (
          <div className="absolute right-0 top-full mt-2 bg-white/[0.05] border border-white/[0.1] rounded-lg p-4 z-50">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => navigate(e.target.value)}
              max={today}
              className="px-3 py-2 rounded-lg bg-white/[0.08] border border-white/[0.1] text-white text-sm"
            />
          </div>
        )}
      </div>
    </div>
  )
}
