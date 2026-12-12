'use client'

import { useState } from 'react'
import { COMPANION, TRICKS, nextTrick, trinketFor } from '@/lib/companion'
import type { Companion } from '@/components/game/use-companion'

interface CompanionCardProps {
  companion: Companion
  bond: number
}

/** Karma's page: name, tricks learned through Bond, and the satchel of finds. */
export function CompanionCard({ companion, bond }: CompanionCardProps) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(companion.name)
  const next = nextTrick(bond)
  const finds = companion.trinkets.map((t) => trinketFor(t.key)).filter((t) => t !== null)

  async function save() {
    setEditing(false)
    if (draft.trim() !== companion.name) await companion.rename(draft)
  }

  return (
    <section className="mb-5 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3.5">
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
      <p className="text-xs text-white/40">Your wolf-dog. Pet her on the Quests screen.</p>

      <ul className="mt-3 space-y-1.5">
        {TRICKS.map((t) => (
          <li key={t.key} className="flex items-baseline justify-between gap-3">
            <span className={companion.knows[t.key] ? 'text-sm font-semibold text-[#C8A96E]' : 'text-sm text-white/25'}>
              {t.name}
            </span>
            <span className="text-right text-[11px] text-white/40">
              {companion.knows[t.key] ? t.blurb : `Bond ${COMPANION.tricks[t.key]}`}
            </span>
          </li>
        ))}
      </ul>
      {next && (
        <p className="mt-2 text-xs text-white/40">
          Learns {next.name} at Bond {next.bond}. Walks raise Bond.
        </p>
      )}

      <h4 className="mt-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-white/30">Satchel</h4>
      {finds.length === 0 ? (
        <p className="mt-1.5 text-xs text-white/35">
          Empty. Once she learns Fetch, she sometimes brings something back after a good day.
        </p>
      ) : (
        <ul className="mt-1.5 space-y-1.5">
          {finds.map((t) => (
            <li key={t.key}>
              <p className="text-sm text-white/70">{t.name}</p>
              <p className="text-[11px] italic text-white/35">{t.flavour}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
