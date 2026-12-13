// Colour system. Each domain has one accent, shared with the Core Pillar
// palette so the app reads as one system: food is amber, training rose,
// the trail emerald, the desk violet, stillness sky. Gold stays the
// colour of XP, levels and rank.

import type { Attribute } from './character'
import type { Domain, Habit, TimeOfDay } from '../types/game'

/** Ember: XP, levels and rank — the one loud colour (gold before 0.10). */
export const EMBER = '#FF6B1A'
/** Old name for the XP accent, kept so existing imports read the same. */
export const GOLD = EMBER

export const DOMAIN_COLORS: Record<Domain, string> = {
  hearth: '#F59E0B',
  court: '#F43F5E',
  trail: '#10B981',
  desk: '#8B5CF6',
  stillness: '#0EA5E9',
  company: '#EC4899',
  devotion: '#FFC72C',
}

export const TIME_COLORS: Record<TimeOfDay, string> = {
  morning: '#FBBF24',
  afternoon: '#FB923C',
  evening: '#818CF8',
}

/** One colour per ability, as on the Hero sheet. */
export const ATTRIBUTE_COLORS: Record<Attribute, string> = {
  strength: '#F87171',
  dexterity: '#34D399',
  constitution: '#FBBF24',
  intelligence: '#60A5FA',
  wisdom: '#A78BFA',
  charisma: '#F472B6',
}

/** Ring colours for the Today row. */
export const RING_COLORS = { quests: '#10B981', xp: GOLD, streak: '#F43F5E' } as const

/** A quest's accent: its domain's colour, or gold for a custom habit with no domain. */
export function habitColor(habit: Pick<Habit, 'domain'>): string {
  return habit.domain ? DOMAIN_COLORS[habit.domain] : GOLD
}

/** `#RRGGBB` plus an alpha from 0 to 1, as an rgba() string. */
export function alpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
}
