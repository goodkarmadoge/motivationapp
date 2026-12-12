'use client'

import type { Character } from '@/components/game/use-character'
import type { HudMode, TextScale } from '@/types/game'

const HUD_OPTIONS: { value: HudMode; label: string }[] = [
  { value: 'full', label: 'Full' },
  { value: 'minimal', label: 'Minimal' },
  { value: 'off', label: 'Off' },
]
const TEXT_OPTIONS: TextScale[] = [100, 115, 130]

function Segmented<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="text-sm text-white/60">{label}</span>
      <div role="radiogroup" aria-label={label} className="flex rounded-xl border border-white/[0.08] p-0.5">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={o.value === value}
            onClick={() => onChange(o.value)}
            className={`rounded-lg px-2.5 py-1 text-xs ${
              o.value === value ? 'bg-white/[0.08] text-white/85' : 'text-white/35'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

/** HUD density and text size, saved to the profile. */
export function DisplaySettings({ character }: { character: Character }) {
  const { hudMode, textScale } = character.profile
  return (
    <section className="mb-5 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
      <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">Display</h3>
      <Segmented label="HUD" options={HUD_OPTIONS} value={hudMode} onChange={(v) => character.setDisplay(v, textScale)} />
      <Segmented
        label="Text size"
        options={TEXT_OPTIONS.map((v) => ({ value: v, label: `${v}%` }))}
        value={textScale}
        onChange={(v) => character.setDisplay(hudMode, v)}
      />
    </section>
  )
}
