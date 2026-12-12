'use client'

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

const SIZE = 148
const STROKE = 13
const GAP = 3

/** Three nested arcs, outermost first, drawn from 12 o'clock. */
function Rings({ bands }: { bands: Band[] }) {
  return (
    <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} className="-rotate-90 shrink-0" aria-hidden>
      {bands.map((b, i) => {
        const r = SIZE / 2 - STROKE / 2 - i * (STROKE + GAP)
        const c = 2 * Math.PI * r
        const pct = Math.min(Math.max(b.pct, 0), 1)
        return (
          <g key={b.key}>
            <circle cx={SIZE / 2} cy={SIZE / 2} r={r} fill="none" stroke={b.color} strokeOpacity={0.2} strokeWidth={STROKE} />
            <circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={r}
              fill="none"
              stroke={b.color}
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={c}
              strokeDashoffset={c * (1 - pct)}
              className="transition-[stroke-dashoffset] duration-700 ease-out"
              style={pct > 0 ? { filter: `drop-shadow(0 0 5px ${b.color}80)` } : undefined}
            />
          </g>
        )
      })}
    </svg>
  )
}

/** Today at a glance: quests toward the bar, XP toward the next level, and the streak or program. */
export function TodayRings({ state }: { state: GameState }) {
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
      className="mb-6 flex items-center gap-5 rounded-[28px] border border-white/[0.06] bg-gradient-to-br from-white/[0.05] to-white/[0.01] p-5 animate-fade-up"
      aria-label={bands.map((b) => `${b.label} ${b.value}${b.of}`).join(', ')}
    >
      <Rings bands={bands} />
      <ul className="flex-1 space-y-3">
        {bands.map((b) => (
          <li key={b.key}>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: b.color }}>
              {b.label}
            </p>
            <p className="tabular-nums leading-tight">
              <span className="text-2xl font-semibold text-white/90">{b.value}</span>
              <span className="text-sm text-white/30">{b.of}</span>
            </p>
          </li>
        ))}
      </ul>
      {todayTotal === 0 && <span className="sr-only">No quests today</span>}
    </section>
  )
}
