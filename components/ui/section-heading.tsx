import type { ReactNode } from 'react'

interface SectionHeadingProps {
  title: string
  /** One short line under the title, in small mono capitals. */
  hint?: string
  /** Something to sit at the right edge (a picker, a count). */
  right?: ReactNode
}

/** Section heading: wide display title, mono hint. */
export function SectionHeading({ title, hint, right }: SectionHeadingProps) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3 animate-fade-up">
      <div className="min-w-0">
        <h2 className="rpg-title text-lg leading-tight">{title}</h2>
        {hint && <p className="mt-1 rpg-hint">{hint}</p>}
      </div>
      {right}
    </div>
  )
}
