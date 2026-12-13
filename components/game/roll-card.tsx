'use client'

import { useEffect, useState } from 'react'
import { TRAILCRAFT, type RollResult } from '@/lib/trailcraft'
import type { Habit } from '@/types/game'
import type { Trail } from './use-trail'

const GOLD = '#FF6B1A'

const RESULT_STYLE: Record<RollResult, { color: string; line: (quest: string) => string }> = {
  map: { color: '#F43F5E', line: () => 'Karma ate the map. No bonus today.' },
  nothing: { color: 'rgba(255,255,255,0.45)', line: () => 'A quiet trail. No bonus today.' },
  small: { color: '#10B981', line: (q) => `+${TRAILCRAFT.smallBonusXp} XP on ${q}` },
  big: { color: '#0EA5E9', line: (q) => `+${TRAILCRAFT.bigBonusXp} XP on ${q}` },
  critical: { color: GOLD, line: (q) => `Double XP on ${q}` },
}

/** A d20 drawn as a hexagon with its inner triangle. While rolling it tumbles through faces, then lands with a pop. */
function Die({ value, color, rolling }: { value: number | null; color: string; rolling: boolean }) {
  const [face, setFace] = useState<number | null>(null)
  useEffect(() => {
    if (!rolling) return
    const id = window.setInterval(() => setFace(1 + Math.floor(Math.random() * TRAILCRAFT.die)), 70)
    return () => window.clearInterval(id)
  }, [rolling])
  const shown = rolling ? (face ?? '?') : (value ?? '?')
  return (
    <svg
      key={rolling ? 'rolling' : `landed-${value}`}
      viewBox="0 0 64 64"
      className={`h-16 w-16 flex-shrink-0 ${rolling ? 'die-tumble' : value !== null ? 'die-land' : ''}`}
      aria-hidden
    >
      <polygon points="32,3 57,17.5 57,46.5 32,61 7,46.5 7,17.5" fill={`${color}1f`} stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <polygon points="32,14 50,44 14,44" fill="none" stroke={color} strokeOpacity={0.35} strokeWidth={1.25} strokeLinejoin="round" />
      <text x="32" y="38" textAnchor="middle" fontSize={17} fontWeight={700} fill={value === null && !rolling ? color : '#fff'}>
        {shown}
      </text>
    </svg>
  )
}

function SparkPips({ held }: { held: number }) {
  return (
    <span className="flex items-center gap-1" role="img" aria-label={`${held} of ${TRAILCRAFT.maxSparks} Sparks`}>
      {Array.from({ length: TRAILCRAFT.maxSparks }, (_, i) => (
        <svg key={i} viewBox="0 0 10 10" className="h-2.5 w-2.5">
          <path d="M5 0 L6.4 3.6 L10 5 L6.4 6.4 L5 10 L3.6 6.4 L0 5 L3.6 3.6 Z" fill={i < held ? '#FBBF24' : 'rgba(255,255,255,0.12)'} />
        </svg>
      ))}
    </span>
  )
}

/** Today's d20: roll once, re-roll for a Spark (or free once a week with Steady Hand). */
export function RollCard({ trail, habits }: { trail: Trail; habits: Habit[] }) {
  if (!trail.enabled) return null
  const { day, outcome, busy } = trail
  const style = outcome ? RESULT_STYLE[outcome.result] : null
  const quest = habits.find((h) => h.id === outcome?.questId)?.name ?? 'a quest'
  const modTotal = day?.roll ? day.modifier : trail.modifiers.reduce((s, m) => s + m.value, 0)

  return (
    <section className="mb-6 flex items-center gap-4 rpg-card p-4 animate-fade-up">
      <Die value={day?.roll ?? null} color={style?.color ?? GOLD} rolling={busy} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h3 className="rpg-label">Trail roll</h3>
          <SparkPips held={trail.sparks} />
        </div>
        {outcome && style ? (
          <p className="mt-1 text-sm font-semibold" style={{ color: style.color }}>
            {style.line(quest)}
            {modTotal > 0 && <span className="ml-1.5 text-xs font-normal text-white/35">({outcome.natural}+{modTotal})</span>}
          </p>
        ) : (
          <p className="mt-1 text-sm text-white/55">Roll the d20 for today’s bonus.</p>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {!day?.roll &&
            trail.modifiers.map((m) => (
              <span key={m.label} className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] text-white/55">
                {m.label} +{m.value}
              </span>
            ))}
          {!day?.roll ? (
            <button
              type="button"
              disabled={busy}
              onClick={trail.roll}
              className="rounded-full px-3.5 py-1 text-xs font-semibold text-black transition active:scale-95 disabled:opacity-50"
              style={{ background: GOLD }}
            >
              Roll
            </button>
          ) : (
            <>
              {trail.freeRerolls > 0 && (
                <button type="button" disabled={busy} onClick={() => trail.reroll(true)} className="rounded-full border border-white/15 px-3 py-1 text-xs text-white/75 transition active:scale-95 disabled:opacity-50">
                  Free re-roll
                </button>
              )}
              <button
                type="button"
                disabled={busy || trail.sparks < TRAILCRAFT.rerollCost}
                onClick={() => trail.reroll(false)}
                className="rounded-full border border-amber-300/30 px-3 py-1 text-xs text-amber-200/90 transition active:scale-95 disabled:opacity-35"
              >
                Re-roll · 1 Spark
              </button>
            </>
          )}
        </div>
        {trail.error && <p role="alert" className="mt-1.5 text-xs text-rose-300">{trail.error}</p>}
      </div>
    </section>
  )
}
