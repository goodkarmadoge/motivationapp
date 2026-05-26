'use client'

import { useState, useEffect } from 'react'
import { TabNav, type Tab } from './tab-nav'
import { DashboardHeader } from './dashboard-header'
import { UserHeader } from './user-header'
import { DateNav } from '@/components/ui/date-nav'
import { HabitsTab } from '@/components/habits/habits-tab'
import { CoreScoresTab } from '@/components/core-scores/core-scores-tab'
import { VisualizeTab } from '@/components/visualize/visualize-tab'
import { GoalsTab } from '@/components/goals/goals-tab'
import { calculateAverageScore, calculateHabitScore } from '@/lib/habits'
import type { DailyLog, WeeklyLog } from '@/types/habit'

interface DashboardShellProps {
  initialLog: DailyLog
  initialWeeklyLog: WeeklyLog | null
  today: string          // server UTC fallback
  selectedDate: string
  isDemo?: boolean
  userFirstName?: string
}

function localDateISO(): string {
  return new Intl.DateTimeFormat('en-CA').format(new Date())
}

export function DashboardShell({
  initialLog,
  initialWeeklyLog,
  today,
  selectedDate,
  isDemo,
  userFirstName,
}: DashboardShellProps) {
  const [activeTab, setActiveTab] = useState<Tab>('habits')
  const [log, setLog] = useState<DailyLog>(initialLog)
  // Start with server value; immediately corrected to device local date on mount
  const [clientToday, setClientToday] = useState(today)

  useEffect(() => {
    setClientToday(localDateISO())
  }, [])

  const averageScore = calculateAverageScore(log)
  const habitScore = calculateHabitScore(log)

  return (
    <div className="min-h-screen bg-[#0C0C0C]">
      <div className="max-w-[430px] mx-auto px-4 sm:px-5 pt-5 pb-24">
        {isDemo ? (
          <div className="mb-4 flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-2.5 animate-fade-up">
            <p className="text-sm text-white/40">
              <span className="font-semibold text-white/60">Demo mode</span> — data is not saved.
            </p>
            <a
              href="/api/demo/stop"
              className="text-xs font-semibold text-white/28 underline underline-offset-2 hover:text-white/60 transition-colors"
            >
              Exit demo
            </a>
          </div>
        ) : userFirstName ? (
          <UserHeader firstName={userFirstName} />
        ) : null}

        <DashboardHeader averageScore={averageScore} habitScore={habitScore} date={selectedDate} />

        <DateNav selectedDate={selectedDate} today={clientToday} serverToday={today} />

        {activeTab === 'habits' && (
          <HabitsTab
            log={log}
            weeklyLog={initialWeeklyLog}
            selectedDate={selectedDate}
            today={clientToday}
            onLogChange={setLog}
            isDemo={isDemo}
          />
        )}
        {activeTab === 'core-scores' && (
          <CoreScoresTab log={log} today={clientToday} onLogChange={setLog} isDemo={isDemo} />
        )}
        {activeTab === 'insights' && <VisualizeTab today={clientToday} isDemo={isDemo} />}
        {activeTab === 'goals' && (
          <GoalsTab
            log={log}
            weeklyLog={initialWeeklyLog}
            selectedDate={selectedDate}
            today={clientToday}
            onLogChange={setLog}
            isDemo={isDemo}
          />
        )}
      </div>
      <TabNav active={activeTab} onChange={setActiveTab} />
    </div>
  )
}
