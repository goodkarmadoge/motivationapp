'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Segmented } from '@/components/ui/segmented'
import { SectionHeading } from '@/components/ui/section-heading'
import { GoalCard } from './goal-card'
import { ExploreTab } from './explore-tab'
import { WeekRecapSection } from '@/components/integrate/week-recap-section'
import { upsertDailyLog } from '@/app/dashboard/actions'
import { isFriday } from '@/lib/habits'
import { sayAmbient } from '@/components/game/ambient'
import type { DailyLog, WeeklyLog } from '@/types/habit'

const GOALS = [
  { id: 'get-fit', category: 'Physical Health', headline: 'Get Fit', subline: 'Reach 15% Body Fat', imageUrl: 'https://images.unsplash.com/photo-1551632811-561732d1e306?w=800&q=80' },
  { id: 'be-bold', category: 'Mindset', headline: 'Be Bold', subline: 'Reach out. Make big plans.', imageUrl: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&q=80' },
  { id: 'be-uncomfortable', category: 'Growth', headline: 'Be Uncomfortable', subline: 'Push yourself to grow.', imageUrl: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&q=80' },
]

type SubTab = 'goals' | 'explore'

function CompassIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="10" />
      <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
    </svg>
  )
}

interface GoalsTabProps {
  log: DailyLog
  weeklyLog: WeeklyLog | null
  selectedDate: string
  today: string
  onLogChange: (log: DailyLog) => void
  isDemo?: boolean
}

export function GoalsTab({ log, weeklyLog, selectedDate, today, onLogChange, isDemo }: GoalsTabProps) {
  const [subtab, setSubtab] = useState<SubTab>('goals')
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [notes, setNotes] = useState<Record<string, string>>({})
  const saveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({})

  // Reflection state
  const logRef = useRef<DailyLog>(log)
  useEffect(() => {
    logRef.current = log
  }, [log])
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [reflectionText, setReflectionText] = useState(log.evening_reflection ?? '')
  const [reflectionSaved, setReflectionSaved] = useState(false)

  // The dashboard remounts this tab for each date (keyed on selectedDate),
  // so state starts fresh per day and only the day's notes need loading.
  useEffect(() => {
    if (isDemo) return
    let current = true
    fetch(`/api/goal-note?date=${selectedDate}`)
      .then((r) => r.ok ? r.json() : {})
      .then((data: Record<string, string>) => { if (current) setNotes(data) })
      .catch(() => {})
    return () => { current = false }
  }, [isDemo, selectedDate])

  const handleToggle = useCallback((id: string) => {
    setExpandedId((prev) => (prev === id ? null : id))
  }, [])

  const handleNoteChange = useCallback((goalId: string, text: string) => {
    setNotes((prev) => ({ ...prev, [goalId]: text }))
  }, [])

  const handleNoteSave = useCallback((goalId: string, currentNotes: Record<string, string>, date: string) => {
    if (isDemo) return
    clearTimeout(saveTimers.current[goalId])
    saveTimers.current[goalId] = setTimeout(() => {
      fetch('/api/goal-note', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goalId, noteText: currentNotes[goalId] ?? '', date }),
      }).catch(() => {})
    }, 300)
  }, [isDemo])

  const handleChange = useCallback(
    (fields: Partial<DailyLog>) => {
      const next = { ...logRef.current, ...fields } as DailyLog
      logRef.current = next
      onLogChange(next)
      if (isDemo) return
      if (debounceRef.current) clearTimeout(debounceRef.current)
      debounceRef.current = setTimeout(() => {
        upsertDailyLog(selectedDate, logRef.current)
      }, 800)
    },
    [selectedDate, onLogChange, isDemo]
  )

  function saveReflection() {
    const first = !logRef.current.evening_reflection?.trim() && reflectionText.trim() !== ''
    handleChange({ evening_reflection: reflectionText })
    if (first) sayAmbient('reflection')
    setReflectionSaved(true)
    setTimeout(() => setReflectionSaved(false), 2000)
  }

  return (
    <div>
      <SectionHeading title="Oaths" hint="Keep these in sight. Let them pull you forward." />
      <div className="mb-6 animate-fade-up">
        <Segmented
          full
          label="Oaths view"
          value={subtab}
          onChange={setSubtab}
          options={[
            { value: 'goals', label: 'Oaths' },
            { value: 'explore', label: <><CompassIcon className="h-3.5 w-3.5" /> Explore</> },
          ]}
        />
      </div>

      {subtab === 'goals' && (
        <>

          <div className="space-y-3 mb-10">
            {GOALS.map((goal, i) => (
              <GoalCard
                key={goal.id}
                {...goal}
                index={i}
                expanded={expandedId === goal.id}
                note={notes[goal.id] ?? ''}
                onToggle={() => handleToggle(goal.id)}
                onNoteChange={(text) => handleNoteChange(goal.id, text)}
                onNoteSave={() => handleNoteSave(goal.id, notes, selectedDate)}
              />
            ))}
          </div>

          {/* Divider */}
          <div className="journal-rule mb-8" />

          {/* Reflection */}
          <section className="mb-8 animate-fade-up" style={{ animationDelay: '150ms' }}>
            <p className="journal-label mb-3">Evening reflection</p>
            <textarea
              value={reflectionText}
              onChange={(e) => setReflectionText(e.target.value)}
              placeholder="What went well today? What would you do differently?"
              rows={4}
              className="journal-tile w-full px-4 py-3 font-serif text-[15px] leading-relaxed resize-none focus:outline-none focus:border-[#C8A96E]/35 placeholder:italic placeholder:text-white/25 text-[#F6EBCB]/85 transition-colors"
            />
            <button
              type="button"
              onClick={saveReflection}
              className="mt-2.5 w-full py-3 text-sm font-semibold rounded-full border border-[#C8A96E]/30 bg-[#C8A96E]/10 text-[#E3CB92] hover:bg-[#C8A96E]/18 active:scale-[0.99] transition-all"
            >
              {reflectionSaved ? '✓ Written' : 'Write it down'}
            </button>
          </section>

          {/* End of Week Recap */}
          <WeekRecapSection weeklyLog={weeklyLog} isFriday={isFriday(today)} today={today} />
        </>
      )}

      {subtab === 'explore' && <ExploreTab />}
    </div>
  )
}
