'use client'

import { Bar } from '@/components/ui/bar'
import { RING_COLORS } from '@/lib/palette'
import { RULES } from '@/lib/game'
import type { GameState } from '@/types/game'

const MILESTONES = Object.keys(RULES.milestones).map(Number).sort((a, b) => a - b)

/** Next streak milestone above `streak`, or the next multiple of the last one. */
function nextMilestone(streak: number): number {
  const last = MILESTONES[MILESTONES.length - 1]
  return MILESTONES.find((m) => m > streak) ?? Math.ceil((streak + 1) / last) * last
}

interface Band {
  key: string
  label: string
  value: string
  of: string
  color: string
  pct: number
}

/** Today at a glance: quests toward the bar, XP toward the next level, and the streak or program. */
export function TodayBars({ state }: { state: GameState }) {
  const { todayDone, todayTotal, todayTarget, xpIntoLevel, xpForLevel, level, currentStreak, program } = state
  const goal = nextMilestone(currentStreak)
  const inProgram = program && !program.completed && program.fallenOnDay === null

  const bands: Band[] = [
    {
      key: 'quests',
      label: 'Quests',
      value: `${todayDone}`,
      of: `/${todayTarget}`,
      color: RING_COLORS.quests,
      pct: todayTarget > 0 ? todayDone / todayTarget : 0,
    },
    {
      key: 'xp',
      label: `Level ${level}`,
      value: `${xpIntoLevel}`,
      of: `/${xpForLevel}`,
      color: RING_COLORS.xp,
      pct: xpForLevel > 0 ? xpIntoLevel / xpForLevel : 0,
    },
    inProgram
      ? { key: 'run', label: 'Program', value: `${program.day}`, of: `/${program.length}`, color: RING_COLORS.streak, pct: program.day / program.length }
      : { key: 'streak', label: 'Streak', value: `${currentStreak}`, of: `/${goal}`, color: RING_COLORS.streak, pct: currentStreak / goal },
  ]

  return (
    <section
      className="mb-6 rpg-card p-5 animate-fade-up"
      aria-label={bands.map((b) => `${b.label} ${b.value}${b.of}`).join(', ')}
    >
      <ul className="space-y-3.5">
        {bands.map((b) => (
          <li key={b.key}>
            <div className="flex items-baseline justify-between">
              <span className="rpg-label" style={{ color: b.color }}>
                {b.label}
              </span>
              <span className="tabular-nums leading-none">
                <span className="font-display text-xl font-black text-white/90">{b.value}</span>
                <span className="font-mono text-xs text-white/30">{b.of}</span>
              </span>
            </div>
            <Bar value={b.pct} color={b.color} segments={b.key === 'quests' ? Math.max(Number(b.of.slice(1)), 1) : undefined} height={8} className="mt-1.5" />
          </li>
        ))}
      </ul>
      {todayTotal === 0 && <span className="sr-only">No quests today</span>}
    </section>
  )
}
