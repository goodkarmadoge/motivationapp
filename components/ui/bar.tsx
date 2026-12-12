import { cn } from '@/lib/utils'

interface BarProps {
  /** 0 to 1. */
  value: number
  color: string
  /** Split the bar into this many blocks; leave out for a smooth fill. */
  segments?: number
  /** Height in px. */
  height?: number
  label?: string
  className?: string
}

/** A progress bar, square-edged. The track is faint white; segments fill whole blocks. */
export function Bar({ value, color, segments, height = 8, label, className }: BarProps) {
  const pct = Math.min(Math.max(value, 0), 1)
  const a11y = label
    ? { role: 'progressbar' as const, 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.round(pct * 100) }
    : { 'aria-hidden': true as const }

  if (segments) {
    const filled = Math.floor(pct * segments + 1e-9)
    return (
      <div className={cn('flex gap-[3px]', className)} {...a11y}>
        {Array.from({ length: segments }, (_, i) => (
          <span
            key={i}
            className="flex-1 rounded-[2px] transition-colors duration-500"
            style={{ height, backgroundColor: i < filled ? color : 'rgba(255,255,255,0.08)' }}
          />
        ))}
      </div>
    )
  }

  return (
    <div className={cn('overflow-hidden rounded-[2px] bg-white/[0.08]', className)} style={{ height }} {...a11y}>
      <div
        className="h-full rounded-[2px] transition-[width] duration-700 ease-out"
        style={{ width: `${pct * 100}%`, backgroundColor: color, boxShadow: pct > 0 ? `0 0 8px ${color}55` : undefined }}
      />
    </div>
  )
}
