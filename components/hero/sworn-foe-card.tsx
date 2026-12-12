'use client'

import { useState } from 'react'
import { CHARACTER, normalizeTag } from '@/lib/character'
import type { Character } from '@/components/game/use-character'
import type { Game } from '@/components/game/use-game'

interface SwornFoeCardProps {
  game: Game
  character: Character
}

/** Name what you are hunting, then mark the quests that fight it (+2 XP each). */
export function SwornFoeCard({ game, character }: SwornFoeCardProps) {
  const { swornFoes } = character.profile
  const [draft, setDraft] = useState('')
  const canAdd = swornFoes.length < character.slots
  const quests = game.habits.filter((h) => h.archived_on === null)

  const add = () => {
    const foe = normalizeTag(draft)
    if (!foe || swornFoes.includes(foe)) return
    setDraft('')
    void character.setSwornFoes([...swornFoes, foe])
  }

  return (
    <section className="mb-5 rounded-[28px] border border-white/[0.06] bg-white/[0.02] p-4">
      <div className="flex items-baseline justify-between">
        <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">Sworn Foe</h3>
        <span className="text-[10px] text-white/30">+{CHARACTER.foeBonusXp} XP on quests that fight it</span>
      </div>

      {swornFoes.map((foe) => (
        <div key={foe} className="mt-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold capitalize text-[#C8A96E]">{foe}</p>
            <button
              type="button"
              onClick={() => character.setSwornFoes(swornFoes.filter((f) => f !== foe))}
              className="text-[10px] uppercase tracking-widest text-white/30 hover:text-white/60"
            >
              Release
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {quests.map((h) => {
              const on = (h.tags ?? []).includes(foe)
              return (
                <button
                  key={h.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    character.setTags(h, on ? (h.tags ?? []).filter((t) => t !== foe) : [...(h.tags ?? []), foe])
                  }
                  className={`rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                    on ? 'border-[#C8A96E]/60 text-[#C8A96E]' : 'border-white/[0.08] text-white/40'
                  }`}
                >
                  {h.name}
                </button>
              )
            })}
          </div>
        </div>
      ))}

      {canAdd ? (
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            add()
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={CHARACTER.maxTagLength}
            placeholder="e.g. Doomscroll"
            aria-label="Sworn Foe name"
            className="min-w-0 flex-1 rounded-xl border border-white/[0.08] bg-transparent px-3 py-2 text-sm text-white/80 placeholder:text-white/20"
          />
          <button type="submit" className="rounded-xl border border-white/[0.1] px-3 text-xs font-semibold text-white/60">
            Swear
          </button>
        </form>
      ) : (
        <p className="mt-3 text-[10px] text-white/30">Another slot opens at level {character.slots === 1 ? 6 : 10}.</p>
      )}
    </section>
  )
}
