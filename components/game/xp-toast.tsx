'use client'

import { useEffect, useRef, useState } from 'react'

interface XpToastProps {
  totalXp: number
  level: number
}

interface Toast {
  id: number
  delta: number
  levelUp: number | null
}

/** Floats a "+10 XP" or "Level 4" note above the tab bar whenever XP changes. */
export function XpToast({ totalXp, level }: XpToastProps) {
  const prev = useRef({ totalXp, level })
  const [toast, setToast] = useState<Toast | null>(null)

  useEffect(() => {
    const before = prev.current
    prev.current = { totalXp, level }
    if (before.totalXp === totalXp) return
    setToast({
      id: Date.now(),
      delta: totalXp - before.totalXp,
      levelUp: level > before.level ? level : null,
    })
    const timer = setTimeout(() => setToast(null), 1800)
    return () => clearTimeout(timer)
  }, [totalXp, level])

  if (!toast) return null
  const gained = toast.delta > 0

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center" aria-live="polite">
      <div
        key={toast.id}
        className={`animate-scale-in rounded-full border px-4 py-2 text-sm font-semibold tabular-nums shadow-xl backdrop-blur ${
          gained
            ? 'border-[#FF6B1A]/40 bg-[#1a1711]/95 text-[#FF6B1A]'
            : 'border-white/[0.1] bg-[#161616]/95 text-white/55'
        }`}
      >
        {toast.levelUp !== null ? `Level ${toast.levelUp} reached · ` : ''}
        {gained ? '+' : '−'}
        {Math.abs(toast.delta)} XP
      </div>
    </div>
  )
}
