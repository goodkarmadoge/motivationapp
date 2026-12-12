import type { Domain } from '@/types/game'

/** Painted art for each built-in quest, in public/quests (made with Higgsfield). */
const BY_KEY: Record<string, string> = {
  habit_brew_coffee: 'coffee',
  habit_walk_karma: 'walk',
  habit_healthy_breakfast: 'breakfast',
  habit_read_podcast: 'read',
  habit_healthy_lunch: 'lunch',
  habit_drink_water: 'water',
  habit_focus_work: 'focus',
  habit_gym: 'gym',
  habit_cook_meal: 'cook',
  habit_meditation: 'meditation',
  habit_10k_steps: 'steps',
  devotion: 'warriors',
}

/** Art for custom quests, by domain. */
const BY_DOMAIN: Record<Domain, string> = {
  hearth: 'cook',
  court: 'gym',
  trail: 'steps',
  desk: 'focus',
  stillness: 'meditation',
  company: 'friends',
  devotion: 'warriors',
}

/** The art for a quest: its own if it has one, else its domain's, else none. */
export function questArt(habit: { icon_key?: string | null; legacy_key?: string | null; domain?: Domain | null }): string | null {
  const name = BY_KEY[habit.icon_key ?? ''] ?? BY_KEY[habit.legacy_key ?? ''] ?? (habit.domain ? BY_DOMAIN[habit.domain] : undefined)
  return name ? `/quests/${name}.webp` : null
}
