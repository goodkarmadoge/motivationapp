'use client'

import { useState } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { CORE_PILLARS } from '@/lib/habits'
import { alpha } from '@/lib/palette'
import { SectionHeading } from '@/components/ui/section-heading'
import { buildPillarChartData } from './streak-utils'
import type { DailyLog } from '@/types/habit'

interface PillarChartProps {
  logs: DailyLog[]
}

type PillarKey = (typeof CORE_PILLARS)[number]['key']

const AXIS = { fontSize: 10, fill: 'rgba(227,203,146,0.4)', fontFamily: 'var(--font-fraunces), serif' }

function average(values: (number | null)[]): number | null {
  const v = values.filter((x): x is number => x != null)
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null
}

/** Pillar scores over the window. Tap a pillar to bring its line forward. */
export function PillarChart({ logs }: PillarChartProps) {
  const [focus, setFocus] = useState<PillarKey | null>(null)
  const data = buildPillarChartData(logs)

  if (data.length === 0) {
    return (
      <section className="mb-8">
        <SectionHeading title="Pillars" />
        <div className="journal-card p-6 text-center font-serif text-sm italic text-white/40">
          Rate your pillars in Camp to see them here.
        </div>
      </section>
    )
  }

  return (
    <section className="mb-8">
      <SectionHeading title="Pillars" hint="Average over the window · tap one to follow it" />
      <div className="journal-card p-4 animate-fade-up">
        <div className="mb-3 grid grid-cols-5 gap-1.5">
          {CORE_PILLARS.map((p) => {
            const avg = average(data.map((d) => d[p.key as PillarKey]))
            const on = focus === p.key
            const dim = focus !== null && !on
            return (
              <button
                key={p.key}
                type="button"
                aria-pressed={on}
                onClick={() => setFocus(on ? null : (p.key as PillarKey))}
                className="flex flex-col items-center rounded-2xl py-2 transition-all duration-200"
                style={{
                  backgroundColor: on ? alpha(p.color, 0.14) : 'transparent',
                  boxShadow: on ? `inset 0 0 0 1px ${alpha(p.color, 0.4)}` : undefined,
                  opacity: dim ? 0.45 : 1,
                }}
              >
                <span className="font-serif text-xl font-semibold tabular-nums leading-none" style={{ color: p.color }}>
                  {avg == null ? '–' : avg.toFixed(1)}
                </span>
                <span className="mt-1 text-[10px] text-white/50">{p.label}</span>
              </button>
            )
          })}
        </div>
        <ResponsiveContainer width="100%" height={190}>
          <LineChart data={data} margin={{ top: 6, right: 6, left: -26, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="rgba(200,169,110,0.08)" />
            <XAxis
              dataKey="date"
              tick={AXIS}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: string) => v.slice(5).replace('-', '/')}
              minTickGap={24}
            />
            <YAxis domain={[1, 5]} ticks={[1, 3, 5]} tick={AXIS} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{
                background: '#17130F',
                border: '1px solid rgba(200,169,110,0.25)',
                borderRadius: 14,
                color: '#F6EBCB',
                fontSize: 12,
              }}
              labelStyle={{ color: 'rgba(227,203,146,0.6)', fontFamily: 'var(--font-fraunces), serif' }}
              cursor={{ stroke: 'rgba(200,169,110,0.25)' }}
            />
            {CORE_PILLARS.map((p) => {
              const dim = focus !== null && focus !== p.key
              return (
                <Line
                  key={p.key}
                  type="monotone"
                  dataKey={p.key}
                  name={p.label}
                  stroke={p.color}
                  strokeOpacity={dim ? 0.12 : 1}
                  strokeWidth={focus === p.key ? 3 : 2}
                  dot={false}
                  activeDot={dim ? false : { r: 3.5, strokeWidth: 0 }}
                  connectNulls={false}
                  isAnimationActive={false}
                />
              )
            })}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
