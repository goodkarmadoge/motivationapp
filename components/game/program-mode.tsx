import { GOLD } from '@/lib/palette'
import type { ProgramMode } from '@/types/game'

/** Name and accent of each program mode. */
export const MODE_STYLE: Record<ProgramMode, { name: string; color: string }> = {
  normal: { name: 'Normal', color: GOLD },
  last_stand: { name: 'Last Stand', color: '#FBBF24' },
  hard: { name: 'Hard Mode', color: '#F43F5E' },
}

const PATHS: Record<ProgramMode, string> = {
  // Shield with a check
  normal: 'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z M9 12l2 2 4-4',
  // Heart
  last_stand: 'M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z',
  // Flame
  hard: 'M12 3c1 3.5 5 5.5 5 10a5 5 0 01-10 0c0-1.6.6-2.8 1.5-3.8.3 1.4 1 2.3 2 2.8C10 9.5 10.5 6 12 3z',
}

export function ModeIcon({ mode, className }: { mode: ProgramMode; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[mode]} />
    </svg>
  )
}
