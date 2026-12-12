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

/** Boxed tabs: the picked one is filled bone, the rest outlined (range pickers, sub-tabs, filters). */
export function Segmented<T extends string>({ value, options, onChange, full, label }: SegmentedProps<T>) {
  return (
    <div role="tablist" aria-label={label} className={cn('flex gap-2', full ? 'w-full' : 'w-fit')}>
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
              'flex items-center justify-center gap-1.5 rounded-lg border-[1.5px] px-3 py-1.5 text-[12px] font-bold transition-all duration-150 active:translate-x-px active:translate-y-px',
              full && 'flex-1 text-[13px]',
              on
                ? 'border-[#F3EAD8] bg-[#F3EAD8] text-[#0B0A09] shadow-[2px_2px_0_rgba(255,255,255,0.18)]'
                : 'border-white/20 text-white/55 shadow-[2px_2px_0_rgba(255,255,255,0.08)] hover:text-white/80',
            )}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
