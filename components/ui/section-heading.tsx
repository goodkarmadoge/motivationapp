import type { ReactNode } from 'react'

interface SectionHeadingProps {
  title: string
  /** One short line under the title, set in serif italic. */
  hint?: string
  /** Something to sit at the right edge (a picker, a count). */
  right?: ReactNode
}

/** Serif section heading used across Chronicle and Oaths. */
export function SectionHeading({ title, hint, right }: SectionHeadingProps) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3 animate-fade-up">
      <div className="min-w-0">
        <h2 className="journal-title text-lg leading-tight">{title}</h2>
        {hint && <p className="mt-0.5 font-serif text-[13px] italic text-[#E3CB92]/45">{hint}</p>}
      </div>
      {right}
    </div>
  )
}
