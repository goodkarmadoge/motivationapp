'use client'

import { Ring } from '@/components/ui/ring'
import { RING_COLORS } from '@/lib/palette'
import { RULES } from '@/lib/game'
import type { GameState } from '@/types/game'

const MILESTONES = Object.keys(RULES.milestones).map(Number).sort((a, b) => a - b)

/** Next streak milestone above `streak`, or the next multiple of the last one. */
function nextMilestone(streak: number): number {
  const last = MILESTONES[MILESTONES.length - 1]
  return MILESTONES.find((m) => m > streak) ?? Math.ceil((streak + 1) / last) * last
}

interface StatProps {
  label: string
  value: string
  sub: string
  color: string
  pct: number
}

function Stat({ label, value, sub, color, pct }: StatProps) {
  return (
    <div className="flex flex-col items-center gap-2">
      <Ring value={pct} color={color} label={`${label}: ${value}, ${sub}`}>
        <span className="text-lg font-semibold tabular-nums leading-none text-white/90">{value}</span>
      </Ring>
      <div className="text-center">
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color }}>
          {label}
        </p>
        <p className="mt-0.5 text-[11px] tabular-nums text-white/40">{sub}</p>
      </div>
    </div>
  )
}

/** Today at a glance: quests toward the day's bar, XP toward the next level, the streak. */
export function TodayRings({ state }: { state: GameState }) {
  const { todayDone, todayTotal, todayTarget, xpIntoLevel, xpForLevel, level, currentStreak, program } = state
  const goal = nextMilestone(currentStreak)
  const streakPct = program && !program.completed ? program.day / program.length : currentStreak / goal

  return (
    <section className="mb-6 grid grid-cols-3 gap-2 rounded-3xl border border-white/[0.06] bg-gradient-to-b from-white/[0.04] to-white/[0.01] px-3 py-5 animate-fade-up">
      <Stat
        label="Quests"
        value={`${todayDone}`}
        sub={todayTotal === 0 ? 'none today' : `of ${todayTotal} · bar ${todayTarget}`}
        color={RING_COLORS.quests}
        pct={todayTarget > 0 ? todayDone / todayTotal : 0}
      />
      <Stat
        label={`Level ${level}`}
        value={`${Math.round((xpIntoLevel / Math.max(xpForLevel, 1)) * 100)}%`}
        sub={`${xpIntoLevel} / ${xpForLevel} XP`}
        color={RING_COLORS.xp}
        pct={xpForLevel > 0 ? xpIntoLevel / xpForLevel : 0}
      />
      {program && !program.completed ? (
        <Stat label="Program" value={`${program.day}`} sub={`of ${program.length} days`} color={RING_COLORS.streak} pct={streakPct} />
      ) : (
        <Stat label="Streak" value={`${currentStreak}`} sub={`next at ${goal} days`} color={RING_COLORS.streak} pct={streakPct} />
      )}
    </section>
  )
}
