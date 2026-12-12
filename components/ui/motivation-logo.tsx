import Image from 'next/image'
import { cn } from '@/lib/utils'

interface MotivationLogoProps {
  size?: number
  className?: string
}

/** Karma's head: the app's mark (public/brand/mark.svg, from the Higgsfield concept). */
export function MotivationLogoMark({ size = 40, className }: MotivationLogoProps) {
  return (
    <Image
      src="/brand/mark.svg"
      alt=""
      aria-hidden
      width={Math.round(size * (1224 / 1372))}
      height={size}
      unoptimized
      priority
      className={className}
    />
  )
}

interface MotivationWordmarkProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
  orientation?: 'horizontal' | 'vertical'
}

/** Mark beside the name, set in the journal serif. */
export function MotivationWordmark({ size = 'md', className, orientation = 'horizontal' }: MotivationWordmarkProps) {
  const logoSize = size === 'sm' ? 30 : size === 'lg' ? 72 : 40
  const textClass = size === 'sm' ? 'text-[19px]' : size === 'lg' ? 'text-4xl' : 'text-2xl'

  return (
    <div
      className={cn(
        orientation === 'horizontal' ? 'flex items-center gap-2.5' : 'flex flex-col items-center gap-3',
        className
      )}
    >
      <MotivationLogoMark size={logoSize} />
      <span className={cn(textClass, 'journal-title leading-none')}>Motivation</span>
    </div>
  )
}
