'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { PillarScoreCard } from './pillar-score-card'
import { PillarWheel } from './pillar-wheel'
import { CORE_PILLARS, calculateDailyScore } from '@/lib/habits'
import { HARD_DAY_MAX_SCORE } from '@/lib/companion'
import { sayAmbient } from '@/components/game/ambient'
import { upsertDailyLog } from '@/app/dashboard/actions'
import type { DailyLog } from '@/types/habit'
import { cn } from '@/lib/utils'

interface CoreScoresTabProps {
  log: DailyLog
  today: string
  onLogChange: (log: DailyLog) => void
  isDemo?: boolean
}

export function CoreScoresTab({ log, today, onLogChange, isDemo }: CoreScoresTabProps) {
  // Latest log for the debounced save; synced after each render.
  const logRef = useRef<DailyLog>(log)
  useEffect(() => {
    logRef.current = log
  }, [log])
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [note, setNote] = useState(log.pillar_note ?? '')
  const [noteSaved, setNoteSaved] = useState(false)

  const handlePillarChange = useCallback(
    (fields: Partial<DailyLog>) => {
      const prev = logRef.current
      const next = { ...prev, ...fields } as DailyLog
      logRef.current = next
      onLogChange(next)

      // Rating all five on a bad day is a Heart act.
      const scored = (l: DailyLog) => CORE_PILLARS.every((p) => (l[p.dbKey] as number | null) != null)
      const sum = CORE_PILLARS.reduce((s, p) => s + ((next[p.dbKey] as number) || 0), 0)
      if (!scored(prev) && scored(next) && sum <= HARD_DAY_MAX_SCORE) sayAmbient('hardDay')

      if (isDemo) return

      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => {
        upsertDailyLog(logRef.current.log_date ?? today, {
          ...logRef.current,
          pillars_submitted_at: new Date().toISOString(),
        })
      }, 800)
    },
    [today, onLogChange, isDemo]
  )

  function saveNote() {
    handlePillarChange({ pillar_note: note })
    setNoteSaved(true)
    setTimeout(() => setNoteSaved(false), 2000)
  }

  const { score, max } = calculateDailyScore(log)

  return (
    <div>
      <h2 className="mb-4 rpg-title text-2xl animate-fade-up">How are you feeling?</h2>
      <PillarWheel log={log} score={score} max={max} />

      {/* Pillar score cards */}
      <div className="flex flex-col gap-2 mb-6">
        {CORE_PILLARS.map((pillar, i) => (
          <PillarScoreCard
            key={pillar.key}
            pillar={pillar}
            value={log[pillar.dbKey] as number | null}
            onChange={(v) => handlePillarChange({ [pillar.dbKey]: v } as Partial<DailyLog>)}
            index={i}
          />
        ))}
      </div>

      <div className="h-px bg-white/[0.05] mb-6" />

      {/* Note */}
      <section className="animate-fade-up" style={{ animationDelay: '300ms' }}>
        <p className="rpg-label mb-3">Notes</p>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Any reflections on your scores today?"
          rows={3}
          className="rpg-tile w-full px-4 py-3 text-[15px] leading-relaxed resize-none focus:outline-none focus:border-[#FF6B1A]/35 placeholder:text-white/25 text-[#F3EAD8]/85 transition-colors"
        />
        <button
          type="button"
          onClick={saveNote}
          className={cn(
            'mt-2.5 w-full py-3 text-sm font-semibold rounded-full transition-all active:scale-[0.99] border',
            noteSaved
              ? 'bg-[#FF6B1A]/15 text-[#FF6B1A] border-[#FF6B1A]/25'
              : 'bg-[#FF6B1A]/10 text-[#F3EAD8] border-[#FF6B1A]/30 hover:bg-[#FF6B1A]/18'
          )}
        >
          {noteSaved ? '✓ Saved' : 'Save Note'}
        </button>
      </section>
    </div>
  )
}
