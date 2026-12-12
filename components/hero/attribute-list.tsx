'use client'

import { useState } from 'react'
import { ATTRIBUTES, CHARACTER } from '@/lib/character'
import { ATTRIBUTE_COLORS, GOLD } from '@/lib/palette'
import type { Character } from '@/components/game/use-character'

const SIZE = 280
const C = SIZE / 2
const R = 92
const RINGS = [0.25, 0.5, 0.75, 1]

/** Point at `share` of the radius on spoke `i` of `n`, from 12 o'clock clockwise. */
function point(i: number, n: number, share: number): [number, number] {
  const angle = -Math.PI / 2 + (i * 2 * Math.PI) / n
  return [C + Math.cos(angle) * R * share, C + Math.sin(angle) * R * share]
}

const path = (pts: [number, number][]) =>
  pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ') + 'Z'

/** The seven attributes (1–20, last 66 days) as a radar. Tap a name for what feeds it. */
export function AttributeList({ character }: { character: Character }) {
  const [open, setOpen] = useState<string | null>(null)
  const n = ATTRIBUTES.length
  const shares = ATTRIBUTES.map((a) => Math.max(character.attributes[a.key] / CHARACTER.maxAttr, 0.04))
  const shape = path(shares.map((s, i) => point(i, n, s)))
  const picked = ATTRIBUTES.find((a) => a.key === open)

  return (
    <section className="mb-5 rounded-[28px] border border-white/[0.06] bg-white/[0.02] px-3 pb-4 pt-4">
      <h3 className="px-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">Attributes</h3>
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        className="mx-auto block w-full max-w-[320px]"
        role="img"
        aria-label={ATTRIBUTES.map((a) => `${a.label} ${character.attributes[a.key]}`).join(', ')}
      >
        <defs>
          <radialGradient id="attr-fill" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={GOLD} stopOpacity={0.05} />
            <stop offset="100%" stopColor={GOLD} stopOpacity={0.32} />
          </radialGradient>
        </defs>
        {RINGS.map((s) => (
          <path
            key={s}
            d={path(ATTRIBUTES.map((_, i) => point(i, n, s)))}
            fill="none"
            stroke="white"
            strokeOpacity={s === 1 ? 0.1 : 0.05}
          />
        ))}
        {ATTRIBUTES.map((_, i) => {
          const [x, y] = point(i, n, 1)
          return <line key={i} x1={C} y1={C} x2={x} y2={y} stroke="white" strokeOpacity={0.05} />
        })}
        <path
          d={shape}
          fill="url(#attr-fill)"
          stroke={GOLD}
          strokeOpacity={0.85}
          strokeWidth={1.5}
          strokeLinejoin="round"
          style={{ filter: `drop-shadow(0 0 10px ${GOLD}55)` }}
        />
        {ATTRIBUTES.map((a, i) => {
          const color = ATTRIBUTE_COLORS[a.key]
          const [px, py] = point(i, n, shares[i])
          const [lx, ly] = point(i, n, 1.32)
          const on = open === a.key
          return (
            <g key={a.key} className="cursor-pointer" onClick={() => setOpen(on ? null : a.key)}>
              <circle cx={px} cy={py} r={4} fill={color} style={{ filter: `drop-shadow(0 0 4px ${color})` }} />
              <circle cx={lx} cy={ly} r={24} fill="transparent" />
              <text
                x={lx}
                y={ly - 4}
                textAnchor="middle"
                fontSize={10}
                fontWeight={600}
                letterSpacing="0.12em"
                fill={on ? color : 'rgba(255,255,255,0.5)'}
              >
                {a.label.toUpperCase()}
              </text>
              <text x={lx} y={ly + 13} textAnchor="middle" fontSize={15} fontWeight={600} fill={color}>
                {character.attributes[a.key]}
              </text>
            </g>
          )
        })}
      </svg>
      <p className="min-h-[1.25rem] px-2 text-center text-xs text-white/45" aria-live="polite">
        {picked ? picked.blurb : 'Tap an attribute to see what feeds it.'}
      </p>
    </section>
  )
}
