'use client'

import { useEffect, useState } from 'react'
import { TabNav, type Tab } from './tab-nav'
import { DashboardHeader } from './dashboard-header'
import { UserHeader } from './user-header'
import { DateNav } from '@/components/ui/date-nav'
import { HabitsTab } from '@/components/habits/habits-tab'
import { CoreScoresTab } from '@/components/core-scores/core-scores-tab'
import { VisualizeTab } from '@/components/visualize/visualize-tab'
import { GoalsTab } from '@/components/goals/goals-tab'
import { Hud } from '@/components/game/hud'
import { KarmaCard } from '@/components/game/karma-card'
import { XpToast } from '@/components/game/xp-toast'
import { DayCelebration } from '@/components/game/day-celebration'
import { HeroBanner } from '@/components/habits/hero-banner'
import { todayBonusXp } from '@/lib/game'
import { useGame } from '@/components/game/use-game'
import { useCharacter } from '@/components/game/use-character'
import { useCompanion } from '@/components/game/use-companion'
import { useTrail } from '@/components/game/use-trail'
import { RollCard } from '@/components/game/roll-card'
import { useFeats } from '@/components/game/use-feats'
import { TrialCard } from '@/components/game/trial-card'
import { DaySummaryCard } from '@/components/game/day-summary-card'
import { SeasonRecapCard } from '@/components/game/season-recap-card'
import { AmbientLine } from '@/components/game/ambient-line'
import { TodayBars } from '@/components/habits/today-bars'
import { WeekStrip } from '@/components/habits/week-strip'
import { HeroTab } from '@/components/hero/hero-tab'
import { useLocalDay } from './use-local-day'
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
  const [activeTab, setActiveTab] = useState<Tab>('quests')
  const [log, setLog] = useState<DailyLog>(initialLog)
  const game = useGame({ initial: initialGame, isDemo, selectedDate, today, log, onLogChange: setLog })
  const character = useCharacter(game, selectedDate, today)
  const companion = useCompanion(game, character.bond, today)
  const trail = useTrail(game, today)
  const feats = useFeats(game, character, today)
  const { textScale, hudMode } = character.profile

  // Text size scales the root font, so every rem-based size follows.
  useEffect(() => {
    document.documentElement.style.fontSize = textScale === 100 ? '' : `${textScale}%`
  }, [textScale])

  return (
    <div className="min-h-screen bg-[#0B0A09]">
      <div className="max-w-[430px] mx-auto px-4 sm:px-5 pt-5 pb-32">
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

        <DashboardHeader date={selectedDate} state={game.state} hideLevel={hudMode === 'off'} />

        <Hud state={game.state} mode={hudMode} tier={character.rank.tier} rankName={character.rank.name} />

        <DateNav selectedDate={selectedDate} today={today} />

        {activeTab === 'quests' && (
          <>
            <WeekStrip game={game} selectedDate={selectedDate} today={today} />
            <HabitsTab
              game={game}
              log={log}
              today={today}
              onLogChange={setLog}
              isDemo={isDemo}
              banner={
                <HeroBanner
                  state={game.state}
                  character={character}
                  xpToday={(game.summaries[selectedDate]?.baseXp ?? 0) + (selectedDate === today ? todayBonusXp(game.state) : 0)}
                  onOpen={() => setActiveTab('hero')}
                />
              }
              after={
                selectedDate === today && (
                  <>
                    <TodayBars state={game.state} />
                    <DaySummaryCard game={game} character={character} feats={feats} today={today} />
                    <SeasonRecapCard feats={feats} dismissible />
                    <KarmaCard game={game} companion={companion} isToday />
                    <RollCard trail={trail} habits={game.habits} />
                    <TrialCard feats={feats} />
                  </>
                )
              }
            />
          </>
        )}
        {activeTab === 'hero' && (
          <HeroTab
            game={game}
            character={character}
            companion={companion}
            trail={trail}
            feats={feats}
            today={today}
            oaths={
              <GoalsTab
                log={log}
                weeklyLog={initialWeeklyLog}
                selectedDate={selectedDate}
                today={today}
                onLogChange={setLog}
                isDemo={isDemo}
              />
            }
          />
        )}
        {activeTab === 'camp' && (
          <CoreScoresTab log={log} today={today} onLogChange={setLog} isDemo={isDemo} />
        )}
        {activeTab === 'chronicle' && <VisualizeTab today={today} isDemo={isDemo} seasons={<SeasonRecapCard feats={feats} />} />}
      </div>
      <AmbientLine line={companion.ambient} />
      <XpToast totalXp={game.state.totalXp} level={game.state.level} ratings={character.ratings} />
      <DayCelebration state={game.state} />
      <TabNav active={activeTab} onChange={setActiveTab} />
    </div>
  )
}
