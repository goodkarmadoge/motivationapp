import type { CSSProperties } from 'react'

const SPARKS = 10

/**
 * The moment a quest is ticked, drawn around the check box: a square pulse,
 * a ring of sparks in the quest's colour and ember, and "+N XP" floating up.
 * Mount it with a new `key` to replay. Purely decorative.
 */
export function QuestBurst({ color, xp }: { color: string; xp: number }) {
  return (
    <span className="pointer-events-none absolute inset-0" aria-hidden="true">
      <span className="check-pulse absolute inset-0 rounded-md border-2" style={{ borderColor: color }} />
      {Array.from({ length: SPARKS }, (_, i) => {
        // Spread evenly with a little wobble; alternate lengths and colours.
        const angle = (360 / SPARKS) * i + (i % 3) * 7 - 7
        const style = {
          '--a': `${angle}deg`,
          '--d': `${i % 2 ? 30 : 42}px`,
          background: i % 3 === 0 ? '#FF6B1A' : i % 3 === 1 ? color : '#F3EAD8',
          animationDelay: `${(i % 4) * 18}ms`,
        } as CSSProperties
        return <span key={i} className="spark absolute left-1/2 top-1/2 h-[5px] w-[5px] rounded-[1px]" style={style} />
      })}
      <span className="xp-float absolute -top-5 left-1/2 whitespace-nowrap font-display text-sm font-black tabular-nums text-[#FF6B1A] [text-shadow:0_1px_6px_rgba(0,0,0,0.8)]">
        +{xp} XP
      </span>
    </span>
  )
}
