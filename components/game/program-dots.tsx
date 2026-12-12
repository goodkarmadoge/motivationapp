import type { DayMark, ProgramProgress } from '@/types/game'

interface ProgramDotsProps {
  program: ProgramProgress
  color: string
  todayCounts: boolean
}

type Dot = DayMark | 'today' | 'ahead'

/**
 * Every day of the run as a dot: met the bar, missed, no quests, today,
 * or still ahead. Hard Mode shows the current unbroken run.
 */
export function ProgramDots({ program, color, todayCounts }: ProgramDotsProps) {
  const past: DayMark[] = program.hardMode
    ? Array.from({ length: Math.max(program.day - 1, 0) }, () => 'hit' as const)
    : program.marks.slice(0, program.length)
  const dots: Dot[] = Array.from({ length: program.length }, (_, i) =>
    i < past.length ? past[i] : i === past.length ? 'today' : 'ahead'
  )

  return (
    <div
      className="grid flex-1 grid-cols-11 gap-[5px]"
      role="img"
      aria-label={`Day ${program.day} of ${program.length}: ${program.daysHit} days hit`}
    >
      {dots.map((d, i) => {
        if (d === 'hit') return <span key={i} className="aspect-square rounded-full" style={{ background: color, boxShadow: `0 0 6px ${color}55` }} />
        if (d === 'miss') return <span key={i} className="aspect-square rounded-full border-[1.5px] border-rose-400/70" />
        if (d === 'rest') return <span key={i} className="aspect-square rounded-full bg-white/15" />
        if (d === 'today')
          return (
            <span
              key={i}
              className={todayCounts ? 'aspect-square rounded-full' : 'aspect-square motion-safe:animate-pulse rounded-full border-2'}
              style={todayCounts ? { background: color } : { borderColor: color }}
            />
          )
        return <span key={i} className="aspect-square rounded-full bg-white/[0.07]" />
      })}
    </div>
  )
}
