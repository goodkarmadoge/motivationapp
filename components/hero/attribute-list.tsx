'use client'

import { useState } from 'react'
import { ATTRIBUTES, CHARACTER } from '@/lib/character'
import { ATTRIBUTE_COLORS, alpha } from '@/lib/palette'
import type { Character } from '@/components/game/use-character'

/** The seven attributes, 1–20, read from the last 66 days. */
export function AttributeList({ character }: { character: Character }) {
  const [open, setOpen] = useState<string | null>(null)
  return (
    <section className="mb-5 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3.5">
      <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">Attributes</h3>
      <ul className="mt-2 divide-y divide-white/[0.04]">
        {ATTRIBUTES.map((a) => {
          const value = character.attributes[a.key]
          const isOpen = open === a.key
          const color = ATTRIBUTE_COLORS[a.key]
          return (
            <li key={a.key}>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : a.key)}
                aria-expanded={isOpen}
                className="flex w-full items-center gap-3 py-2 text-left"
              >
                <span className="w-20 text-sm text-white/75">{a.label}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full" style={{ backgroundColor: alpha(color, 0.12) }}>
                  <span
                    className="block h-full rounded-full transition-[width] duration-700"
                    style={{ width: `${(value / CHARACTER.maxAttr) * 100}%`, backgroundColor: color, boxShadow: `0 0 8px ${alpha(color, 0.5)}` }}
                  />
                </span>
                <span className="w-6 text-right text-sm font-semibold tabular-nums" style={{ color }}>{value}</span>
              </button>
              {isOpen && <p className="pb-2 text-xs text-white/40">{a.blurb} Last 66 days.</p>}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
