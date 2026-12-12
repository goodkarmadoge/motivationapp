'use client'

import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface SegmentedProps<T extends string> {
  value: T
  options: { value: T; label: ReactNode }[]
  onChange: (v: T) => void
  /** Stretch to the full width, each option an equal share. */
  full?: boolean
  label?: string
}

/** Gold-on-ink segmented control (range pickers, sub-tabs). */
export function Segmented<T extends string>({ value, options, onChange, full, label }: SegmentedProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        'flex gap-0.5 rounded-full border border-[#C8A96E]/15 bg-[#17130F] p-1',
        full ? 'w-full' : 'w-fit',
      )}
    >
      {options.map((opt) => {
        const on = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(opt.value)}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold tracking-wide transition-all duration-200',
              full && 'flex-1 text-[13px]',
              on
                ? 'bg-[#C8A96E]/15 text-[#F6EBCB] shadow-[inset_0_0_0_1px_rgba(200,169,110,0.3)]'
                : 'text-white/40 hover:text-white/70',
            )}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
