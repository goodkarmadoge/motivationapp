'use client'

import { useEffect, useRef, useState } from 'react'
import { ATTRIBUTES, CHARACTER, formatModifier, type Attribute } from '@/lib/character'
import { ATTRIBUTE_COLORS } from '@/lib/palette'

interface XpToastProps {
  totalXp: number
  level: number
  /** Score and lifetime points per ability, to name the one a quest just fed. */
  ratings?: Partial<Record<Attribute, { lifetime: number; score: number }>>
}

interface Toast {
  id: number
  from: number
  to: number
  levelUp: number | null
  trait: { key: Attribute; score: number; rose: boolean } | null
}

const SHOW_MS = 2600
const COUNT_MS = 700

/** The ability the latest quest fed most (lifetime points rose the most), if any. */
function risenTrait(before: XpToastProps['ratings'], after: XpToastProps['ratings']): Toast['trait'] {
  let best: Toast['trait'] = null
  let gain = 0
  for (const { key } of ATTRIBUTES) {
    const d = (after?.[key]?.lifetime ?? 0) - (before?.[key]?.lifetime ?? 0)
    if (d > gain) {
      gain = d
      best = { key, score: after?.[key]?.score ?? CHARACTER.minAttr, rose: (after?.[key]?.score ?? 0) > (before?.[key]?.score ?? 0) }
    }
  }
  return best
}

/** Counts from `from` to `to` over COUNT_MS, easing out. */
function useCountUp(from: number, to: number, run: number): number {
  const [value, setValue] = useState(from)
  useEffect(() => {
    if (from === to) return
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const t = Math.min((now - start) / COUNT_MS, 1)
      setValue(Math.round(from + (to - from) * (1 - Math.pow(1 - t, 3))))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [from, to, run])
  return from === to ? to : value
}

/** When XP changes, an "XP earned" card drops from the top, counts up, names the ability it fed, then lifts away. */
export function XpToast({ totalXp, level, ratings }: XpToastProps) {
  const prev = useRef({ totalXp, level, ratings })
  const [toast, setToast] = useState<Toast | null>(null)

  useEffect(() => {
    const before = prev.current
    prev.current = { totalXp, level, ratings }
    if (before.totalXp === totalXp) return
    setToast({
      id: Date.now(),
      from: before.totalXp,
      to: totalXp,
      levelUp: level > before.level ? level : null,
      trait: totalXp > before.totalXp ? risenTrait(before.ratings, ratings) : null,
    })
    const timer = setTimeout(() => setToast(null), SHOW_MS)
    return () => clearTimeout(timer)
  }, [totalXp, level, ratings])

  const shown = useCountUp(toast?.from ?? totalXp, toast?.to ?? totalXp, toast?.id ?? 0)
  if (!toast) return null
  const delta = toast.to - toast.from
  const gained = delta > 0
  const label = ATTRIBUTES.find((a) => a.key === toast.trait?.key)?.label

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-[max(0.75rem,env(safe-area-inset-top))]" aria-live="polite">
      <div
        key={toast.id}
        className="animate-toast-drop w-full max-w-md overflow-hidden rounded-xl border border-black/10 bg-[#F3EAD8] text-[#0B0A09] shadow-[0_12px_30px_rgba(0,0,0,0.55)]"
      >
        <div className="flex items-start justify-between px-4 pt-3">
          <div>
            <p className="text-[11px] font-semibold text-black/50">XP earned</p>
            <p className="mt-0.5 flex items-center gap-1.5 font-display text-[2rem] font-black leading-none tabular-nums">
              <span className={gained ? 'text-[#10b981]' : 'text-rose-500'} aria-hidden="true">
                {gained ? '▲' : '▼'}
              </span>
              {shown.toLocaleString()}
            </p>
          </div>
          <span
            className={`mt-0.5 rounded-full px-2.5 py-1 text-[11px] font-bold tabular-nums ${gained ? 'bg-[#FF6B1A] text-[#0B0A09]' : 'bg-black/10 text-black/60'}`}
          >
            {toast.levelUp !== null ? `Level ${toast.levelUp}!` : `${gained ? '+' : '−'}${Math.abs(delta)} XP`}
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between border-t border-black/10 bg-black/[0.04] px-4 py-1.5 text-[12px] font-semibold">
          {toast.trait && label ? (
            <>
              <span className="flex items-center gap-1.5 text-black/70">
                <span className="h-2 w-2 rounded-[2px]" style={{ background: ATTRIBUTE_COLORS[toast.trait.key] }} aria-hidden="true" />
                {label}
              </span>
              <span className="font-display font-black tabular-nums">
                {toast.trait.rose && <span className="mr-1.5 text-[11px] text-[#10b981]">▲ up</span>}
                {toast.trait.score} <span className="text-black/45">({formatModifier(toast.trait.score)})</span>
              </span>
            </>
          ) : (
            <span className="text-black/50">{gained ? 'Keep going.' : 'Taken back.'}</span>
          )}
        </div>
      </div>
    </div>
  )
}
