'use client'

import { useState } from 'react'
import { TabNav, type Tab } from './tab-nav'
import { DashboardHeader } from './dashboard-header'
import { UserHeader } from './user-header'
import { DateNav } from '@/components/ui/date-nav'
import { HabitsTab } from '@/components/habits/habits-tab'
import { CoreScoresTab } from '@/components/core-scores/core-scores-tab'
import { VisualizeTab } from '@/components/visualize/visualize-tab'
import { GoalsTab } from '@/components/goals/goals-tab'
import { LevelBar } from '@/components/game/level-bar'
import { XpToast } from '@/components/game/xp-toast'
import { useGame } from '@/components/game/use-game'
import { useLocalDay } from './use-local-day'
import { calculateAverageScore, calculateHabitScore } from '@/lib/habits'
import type { DailyLog, WeeklyLog } from '@/types/habit'
import type { GameData } from '@/types/game'

interface DashboardShellProps {
  initialLog: DailyLog
  initialWeeklyLog: WeeklyLog | null
  /** Null when the game tables are missing (migration 004 not run). */
  initialGame: GameData | null
  today: string
  selectedDate: string
  isDemo?: boolean
  userFirstName?: string
  /** Signed in: the time zone saved on the profile (null if none yet). */
  savedTimeZone?: string | null
}

export function DashboardShell({
  initialLog,
  initialWeeklyLog,
  initialGame,
  today,
  selectedDate,
  isDemo,
  userFirstName,
  savedTimeZone,
}: DashboardShellProps) {
  useLocalDay(today, isDemo ? undefined : savedTimeZone)
  const [activeTab, setActiveTab] = useState<Tab>('habits')
  const [log, setLog] = useState<DailyLog>(initialLog)
  const game = useGame({ initial: initialGame, isDemo, selectedDate, today, log, onLogChange: setLog })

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

        <LevelBar state={game.state} />

        <DateNav selectedDate={selectedDate} today={today} />

        {activeTab === 'habits' && (
          <HabitsTab game={game} log={log} today={today} onLogChange={setLog} isDemo={isDemo} />
        )}
        {activeTab === 'core-scores' && (
          <CoreScoresTab log={log} today={today} onLogChange={setLog} isDemo={isDemo} />
        )}
        {activeTab === 'insights' && <VisualizeTab today={today} isDemo={isDemo} />}
        {activeTab === 'goals' && (
          <GoalsTab
            log={log}
            weeklyLog={initialWeeklyLog}
            selectedDate={selectedDate}
            today={today}
            onLogChange={setLog}
            isDemo={isDemo}
          />
        )}
      </div>
      <XpToast totalXp={game.state.totalXp} level={game.state.level} />
      <TabNav active={activeTab} onChange={setActiveTab} />
    </div>
  )
}
