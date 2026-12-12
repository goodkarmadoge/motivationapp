'use client'

import { useState } from 'react'
import { COMPANION, TRICKS, TRINKETS, trinketFor } from '@/lib/companion'
import { DOMAIN_COLORS } from '@/lib/palette'
import type { Companion } from '@/components/game/use-companion'

interface CompanionCardProps {
  companion: Companion
  bond: number
}

/** Karma's page: name, tricks learned through Bond, and the satchel of finds. */
export function CompanionCard({ companion, bond }: CompanionCardProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(companion.name)
  const finds = companion.trinkets.map((t) => trinketFor(t.key)).filter((t) => t !== null)

  async function save() {
    setEditing(false)
    if (draft.trim() !== companion.name) await companion.rename(draft)
  }

  return (
    <section className="mb-5 rounded-[28px] border border-white/[0.06] bg-white/[0.02] p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">Companion</h3>
        {!editing && companion.enabled && (
          <button
            type="button"
            onClick={() => {
              setDraft(companion.name)
              setEditing(true)
            }}
            className="text-[10px] uppercase tracking-widest text-white/30 hover:text-white/60"
          >
            Rename
          </button>
        )}
      </div>

      {editing ? (
        <form
          className="mt-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void save()
          }}
        >
          <input
            autoFocus
            value={draft}
            maxLength={COMPANION.maxNameLength}
            onChange={(e) => setDraft(e.target.value)}
            aria-label="Companion name"
            className="min-w-0 flex-1 rounded-lg border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-sm text-white/85 outline-none focus:border-[#C8A96E]/40"
          />
          <button type="submit" className="rounded-lg bg-white/[0.08] px-3 text-xs font-semibold text-white/70">
            Save
          </button>
        </form>
      ) : (
        <p className="mt-1.5 text-lg font-semibold text-white/85">{companion.name}</p>
      )}
      <BondTrack bond={bond} knows={companion.knows} />

      <div className="mt-5 flex items-baseline justify-between">
        <h4 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">Satchel</h4>
        <span className="text-[10px] tabular-nums text-white/30">
          {finds.length}/{TRINKETS.length}
        </span>
      </div>
      <ul className="mt-2 grid grid-cols-10 gap-1.5">
        {TRINKETS.map((t) => {
          const found = finds.some((f) => f.key === t.key)
          return (
            <li
              key={t.key}
              title={found ? `${t.name}. ${t.flavour}` : 'Not found yet'}
              className={`flex aspect-square items-center justify-center rounded-lg text-[10px] font-semibold ${
                found ? 'border border-[#C8A96E]/40 bg-[#C8A96E]/[0.12] text-[#E3CB92]' : 'border border-dashed border-white/[0.08] text-white/15'
              }`}
            >
              {found ? t.name.replace(/^(a|an|one|the)\s+/i, '').charAt(0).toUpperCase() : '·'}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

const BOND = DOMAIN_COLORS.trail

/** Bond 0–20 as a track, with each trick as a node where it is learned. */
function BondTrack({ bond, knows }: { bond: number; knows: Companion['knows'] }) {
  const max = 20
  const at = (v: number) => `${(Math.min(v, max) / max) * 100}%`
  return (
    <div className="mt-4">
      <div className="flex items-baseline justify-between">
        <h4 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">Bond</h4>
        <span className="text-sm font-semibold tabular-nums" style={{ color: BOND }}>
          {bond}
        </span>
      </div>
      <div className="relative mx-2 mb-7 mt-4 h-1.5 rounded-full bg-white/[0.07]" role="img" aria-label={`Bond ${bond} of ${max}`}>
        <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: at(bond), background: BOND, boxShadow: `0 0 8px ${BOND}88` }} />
        {TRICKS.map((t) => {
          const learned = knows[t.key]
          return (
            <div key={t.key} className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: at(COMPANION.tricks[t.key]) }}>
              <span
                className="block h-4 w-4 rounded-full border-2"
                style={learned ? { background: BOND, borderColor: BOND } : { background: '#0C0C0C', borderColor: 'rgba(255,255,255,0.2)' }}
                title={`${t.name}: ${t.blurb}`}
              />
              <span className={`absolute left-1/2 top-5 -translate-x-1/2 text-[10px] font-semibold ${learned ? 'text-white/80' : 'text-white/30'}`}>
                {t.name}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
