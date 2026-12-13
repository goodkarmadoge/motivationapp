'use client'

import { useEffect, useState, type CSSProperties } from 'react'
import type { GameState } from '@/types/game'

type Moment = { id: number; title: string; line: string }

const SHOW_MS = 2600
const EMBERS = 22

/** Deterministic 0–1 noise from an index, so embers scatter the same way on every render. */
function noise(i: number, salt: number): number {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453
  return x - Math.floor(x)
}

/**
 * The day's two big moments, once each: when today first counts, and when
 * every quest is done. Embers rise from the foot of the screen and a stamp
 * lands in the middle, then it all fades. Nothing blocks the page.
 */
export function DayCelebration({ state }: { state: GameState }) {
  const perfect = state.todayTotal > 0 && state.todayDone >= state.todayTotal
  const [seen, setSeen] = useState({ counts: state.todayCounts, perfect })
  const [moment, setMoment] = useState<Moment | null>(null)

  // Fire on the change only, never on load.
  if (seen.counts !== state.todayCounts || seen.perfect !== perfect) {
    const rose = (!seen.perfect && perfect) || (!seen.counts && state.todayCounts)
    setSeen({ counts: state.todayCounts, perfect })
    if (rose) {
      setMoment({
        id: (moment?.id ?? 0) + 1,
        title: perfect ? 'Perfect day' : 'Today counts',
        line: state.program ? `Day ${state.program.day} of ${state.program.length}` : `${state.currentStreak}-day streak`,
      })
    }
  }

  useEffect(() => {
    if (!moment) return
    navigator.vibrate?.([12, 60, 24])
    const t = setTimeout(() => setMoment(null), SHOW_MS)
    return () => clearTimeout(t)
  }, [moment])

  if (!moment) return null

  return (
    <div key={moment.id} className="pointer-events-none fixed inset-0 z-40 overflow-hidden" role="status" aria-live="polite">
      <div className="veil absolute inset-0" style={{ background: 'radial-gradient(70% 50% at 50% 55%, rgba(255,107,26,0.18), rgba(11,10,9,0.55) 70%)' }} />
      {Array.from({ length: EMBERS }, (_, i) => {
        const size = 3 + Math.round(noise(i, 1) * 4)
        const style = {
          left: `${4 + noise(i, 2) * 92}%`,
          width: size,
          height: size,
          background: i % 4 === 0 ? '#F3EAD8' : '#FF6B1A',
          boxShadow: `0 0 ${size * 2}px #FF6B1A`,
          '--x': `${(noise(i, 3) - 0.5) * 80}px`,
          '--t': `${1.6 + noise(i, 4) * 0.9}s`,
          '--delay': `${noise(i, 5) * 0.5}s`,
        } as CSSProperties
        return <span key={i} className="ember-rise absolute bottom-0 rounded-full" style={style} />
      })}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="stamp-in rounded-lg border-[3px] border-[#FF6B1A] bg-[#0B0A09]/80 px-6 py-3 text-center shadow-[4px_4px_0_rgba(255,107,26,0.45)]">
          <p className="rpg-title text-[2.1rem] uppercase leading-none">{moment.title}</p>
          <p className="mt-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#FF6B1A]">{moment.line}</p>
        </div>
      </div>
    </div>
  )
}
