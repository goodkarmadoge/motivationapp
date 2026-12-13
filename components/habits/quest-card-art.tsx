import { HabitIcon, hasHabitIcon } from '@/components/ui/habit-icons'
import { alpha } from '@/lib/palette'
import { questArt } from '@/lib/quest-art'
import { cn } from '@/lib/utils'
import type { Habit } from '@/types/game'

/** Behind a quest card: its painted scene faded in from the right, or else its icon, large and faint. Brighter once done. */
export function QuestCardArt({ habit, color, done }: { habit: Habit; color: string; done: boolean }) {
  const iconKey = habit.icon_key ?? ''
  const art = questArt(habit)
  return (
    <>
      {art ? (
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={art}
            alt=""
            loading="lazy"
            decoding="async"
            className={cn('absolute inset-y-0 right-0 h-full w-[78%] object-cover object-right transition-[opacity,filter] duration-300', done ? 'opacity-90' : 'opacity-60 saturate-[0.8]')}
          />
          <div
            className="absolute inset-0"
            style={{
              background: 'linear-gradient(90deg, #161412 22%, rgba(22,20,18,0.85) 45%, rgba(22,20,18,0.25) 78%, rgba(22,20,18,0.1) 100%)',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(0deg, ${alpha(color, done ? 0.28 : 0.1)}, transparent 60%)`,
            }}
          />
        </div>
      ) : (
        <div className="pointer-events-none absolute -right-3 top-1/2 -translate-y-1/2" style={{ color: alpha(color, done ? 0.4 : 0.22) }} aria-hidden="true">
          {hasHabitIcon(iconKey) ? (
            <HabitIcon habitKey={iconKey} className="h-28 w-28" />
          ) : (
            <span className="rpg-title block text-[7rem] leading-none !text-current">{habit.name.trim().charAt(0).toUpperCase()}</span>
          )}
        </div>
      )}
    </>
  )
}
