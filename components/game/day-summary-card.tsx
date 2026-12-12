'use client'

import { ATTRIBUTES, attributesOf, bonusXp, masteryLevel, questBonus } from '@/lib/character'
import { DEEDS_RULES, dayXpLines } from '@/lib/deeds'
import { ATTRIBUTE_COLORS, GOLD } from '@/lib/palette'
import type { Character } from './use-character'
import type { Feats } from './use-feats'
import type { Game } from './use-game'
import { useDismissed } from './use-dismissed'

interface DaySummaryProps {
  game: Game
  character: Character
  feats: Feats
  today: string
}

/** Once today counts: one dismissible card with the day's XP, mastery, attributes and deeds. */
export function DaySummaryCard({ game, character, feats, today }: DaySummaryProps) {
  const [dismissed, dismiss] = useDismissed(`day-summary:${today}`)
  const { state, quests, completions, profile, pastTotals } = game
  if (!state.todayCounts || dismissed) return null

  const done = quests.filter((h) => completions[h.id]?.done)
  const trophyXp = feats.trophies.filter((t) => t.on === today).reduce((s, t) => s + t.xp, 0)
  const lines = dayXpLines({
    quests: done.map((h) => {
      const bonus = questBonus(h, profile, pastTotals[h.id] ?? 0)
      return { habit: h, count: completions[h.id]?.count ?? null, bonus, rollXp: game.bonusFor(h) - bonusXp(bonus) }
    }),
    counts: true,
    streak: state.currentStreak,
    perfect: state.todayTotal > 0 && state.todayDone >= state.todayTotal,
    trophyXp: trophyXp || 0,
  })
  const total = lines.reduce((s, l) => s + l.xp, 0)

  const doneIds = new Set(done.map((h) => h.id))
  const mastery = character.mastery
    .filter((m) => doneIds.has(m.habit.id))
    .map((m) => ({ ...m, up: m.level > masteryLevel(pastTotals[m.habit.id] ?? 0) }))
    .sort((a, b) => Number(b.up) - Number(a.up) || b.total - a.total)
    .slice(0, 3)
  const fed = new Set(done.flatMap((h) => attributesOf(h)))
  const attrs = ATTRIBUTES.filter((a) => fed.has(a.key))

  return (
    <section className="mb-6 rounded-[28px] border border-[#C8A96E]/20 bg-[#C8A96E]/[0.04] p-4 animate-fade-up" aria-label="Today's summary">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#E3CB92]/70">The day counts</h3>
          <p className="mt-1 text-2xl font-bold tabular-nums" style={{ color: GOLD }}>+{total} XP</p>
        </div>
        <button type="button" onClick={dismiss} aria-label="Dismiss summary" className="-m-1 p-1 text-white/30 hover:text-white/60">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      <ul className="mt-2 flex flex-wrap gap-1.5">
        {lines.map((l) => (
          <li key={l.label} className="rounded-full bg-white/[0.05] px-2.5 py-0.5 text-[11px] text-white/60">
            {l.label} <span className="font-semibold tabular-nums text-white/80">+{l.xp}</span>
          </li>
        ))}
      </ul>

      {mastery.length > 0 && (
        <div className="mt-3 flex gap-3">
          {mastery.map((m) => (
            <div key={m.habit.id} className="flex min-w-0 flex-1 items-center gap-2">
              <span
                className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border text-[11px] font-bold tabular-nums"
                style={{ borderColor: m.up ? GOLD : 'rgba(255,255,255,0.15)', color: m.up ? GOLD : 'rgba(255,255,255,0.7)' }}
              >
                {m.level}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[11px] text-white/70">{m.habit.name}</span>
                <span className="block text-[10px] text-white/35">{m.up ? 'Mastery up' : m.toNext === null ? 'Mastered' : `${m.toNext} to go`}</span>
              </span>
            </div>
          ))}
        </div>
      )}

      {(attrs.length > 0 || feats.deedsToday.length > 0) && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {attrs.map((a) => (
            <span key={a.key} className="flex items-center gap-1 text-[11px] text-white/55">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: ATTRIBUTE_COLORS[a.key] }} />
              {a.label}
            </span>
          ))}
          {feats.deedsToday.map((d) => (
            <span key={`${d.key}${d.tier}`} className="rounded-full border border-[#C8A96E]/40 px-2 py-0.5 text-[11px] text-[#E3CB92]">
              Deed: {d.name}{d.oneOff ? '' : ` ${DEEDS_RULES.tierNames[d.tier - 1]}`}
            </span>
          ))}
        </div>
      )}
    </section>
  )
}
