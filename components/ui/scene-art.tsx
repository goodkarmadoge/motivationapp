import { cn } from '@/lib/utils'

/** Painted scenes in public/art (made with Higgsfield). */
export type Scene = 'ranger' | 'karma' | 'camp' | 'chronicle'

/**
 * A painted scene behind a card's content: anchored right, faded to the card's ink on the left so text stays legible.
 * Put it first inside a `relative overflow-hidden` card and give the content `relative`.
 */
export function SceneArt({ scene, className, strength = 0.7, wide = false }: { scene: Scene; className?: string; strength?: number; wide?: boolean }) {
  return (
    <div className={cn('pointer-events-none absolute inset-0', className)} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/art/${scene}.webp`} alt="" loading="lazy" decoding="async" className={cn('absolute inset-y-0 right-0 h-full object-cover object-right', wide ? 'w-full' : 'w-[80%]')} style={{ opacity: strength }} />
      <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, #161412 0%, rgba(22,20,18,0.88) 40%, rgba(22,20,18,0.3) 75%, rgba(22,20,18,0.12) 100%)' }} />
      <div className="absolute inset-0" style={{ background: 'linear-gradient(0deg, #161412 0%, transparent 45%)' }} />
    </div>
  )
}
