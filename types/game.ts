export type TimeOfDay = 'morning' | 'afternoon' | 'evening'
export type QuestType = 'yes-no' | 'count'
export type Domain = 'hearth' | 'court' | 'trail' | 'desk' | 'stillness' | 'company' | 'devotion'

/** A habit row. Each active habit is one daily quest. */
export interface Habit {
  id: string
  user_id?: string
  /** Old daily_logs column this habit mirrors, e.g. 'habit_gym'. Null for custom habits. */
  legacy_key: string | null
  name: string
  icon_key: string | null
  time_of_day: TimeOfDay
  type: QuestType
  xp_value: number
  sort_order: number
  active_from: string // YYYY-MM-DD
  archived_on: string | null // YYYY-MM-DD, first day the habit no longer counts
  /** Domain the quest belongs to; feeds an attribute. Null for unsorted custom habits. */
  domain?: Domain | null
  /** Free tags. A tag matching a Sworn Foe earns the foe bonus. */
  tags?: string[]
  /** Optional quests earn XP but never count toward the day's bar. */
  optional?: boolean
}

/** Completion state of one habit on one day. */
export interface QuestEntry {
  done: boolean
  count: number | null
}

/** habit id → entry, for a single day. */
export type DayCompletions = Record<string, QuestEntry>

/** Aggregate for one day, from the daily_quest_summary view. */
export interface DaySummary {
  done: number
  baseXp: number
}

/** log_date → summary. Days with nothing ticked are absent. */
export type SummaryMap = Record<string, DaySummary>

export type ProgramStatus = 'active' | 'completed' | 'abandoned'

/** normal: half the bar, freezes. hard: every quest, drops. last_stand: half the bar, lives. */
export type ProgramMode = 'normal' | 'hard' | 'last_stand'

export interface Program {
  id: string
  user_id?: string
  name: string
  start_date: string
  length_days: number
  hard_mode: boolean
  /** Absent before migration 008: read `hard_mode` instead (see programMode). */
  mode?: ProgramMode
  /** Last Stand only: lives at the start of the run. */
  lives?: number | null
  status: ProgramStatus
  ended_on: string | null
}

export interface ProgramProgress {
  id: string
  name: string
  mode: ProgramMode
  hardMode: boolean
  length: number
  /** Day the user is on, 1..length. */
  day: number
  /** Days that met the bar so far. */
  daysHit: number
  /** Hard Mode only: times a missed day sent the run back to day 1. */
  restarts: number
  completed: boolean
  /** Date the run was completed, if it was. */
  completedOn: string | null
  /** Last Stand only: lives at the start, and lives left. */
  lives: number | null
  livesLeft: number | null
  /** Last Stand only: the day number the last life was lost on, if it was. */
  fallenOnDay: number | null
  /** Each finished calendar day since the start, oldest first (today excluded). */
  marks: DayMark[]
}

/** How a finished day of a program went: met the bar, missed it, or had no quests. */
export type DayMark = 'hit' | 'miss' | 'rest'

/**
 * Hard Mode: XP dropped on missed days that can still be won back by
 * hitting the bar on or before `recoverBy` (the soonest deadline if
 * several drops are open).
 */
export interface PendingDrop {
  amount: number
  missedOn: string
  recoverBy: string
}

export interface GameState {
  totalXp: number
  /** XP earned since the current season began (all XP if no season was given). */
  seasonXp: number
  level: number
  /** XP earned inside the current level. */
  xpIntoLevel: number
  /** XP the current level needs in total. */
  xpForLevel: number
  currentStreak: number
  bestStreak: number
  freezes: number
  /** Past days a freeze protected. */
  frozenDays: string[]
  /** Quests done / total for `today`. */
  todayDone: number
  todayTotal: number
  /** Quests needed today for the day to count. */
  todayTarget: number
  todayCounts: boolean
  program: ProgramProgress | null
  /** Hard Mode: a drop that can still be recovered, if any. */
  pendingDrop: PendingDrop | null
  /** Every day that met the bar, oldest first (today once it counts). */
  countedDays: string[]
  /** Days program runs were completed. */
  programsCompleted: string[]
}

export type HudMode = 'full' | 'minimal' | 'off'
export type TextScale = 100 | 115 | 130

/** The character's saved choices (profiles row). */
export interface ProfileSettings {
  swornFoes: string[]
  homeGrounds: Domain[]
  hudMode: HudMode
  textScale: TextScale
  /** Trailcraft perks learned (lib/trailcraft PerkKey). */
  perks: string[]
  /** Last free respec. */
  perksRespecOn: string | null
}

/** One done quest on one day, for attributes and mastery. */
export interface HistoryRow {
  habitId: string
  date: string
  count: number | null
}

export interface CharacterHistory {
  /** Every done quest, all time. */
  completions: HistoryRow[]
  weekly: {
    week_start: string
    had_social_event: boolean | null
    did_pickleball_cardio: boolean | null
    planned_hosted_event: boolean | null
    gym_4_plus_times: boolean | null
  }[]
  /** Days with an evening reflection, last 66 days. */
  reflectionDays: string[]
}

export interface GameData {
  habits: Habit[]
  summaries: SummaryMap
  programs: Program[]
  dayCompletions: DayCompletions
  /** Null before migration 006 or in demo mode: defaults apply. */
  profile?: ProfileSettings | null
  history?: CharacterHistory
  /** Null in demo mode or if it could not be read: defaults apply. */
  companion?: CompanionData | null
  /** Daily rolls and Sparks spent; null in demo mode or if unreadable. */
  trail?: TrailData | null
  /** Claimed Trophies and one-off deeds; null in demo mode or if unreadable. */
  feats?: FeatsData | null
}

export interface FeatsData {
  trophies: { weekStart: string; trial: string; on: string; xp: number }[]
  /** One-off deed key → day earned. */
  deeds: Record<string, string>
}

/** One stored day of the d20: the natural roll and what was spent on it. */
export interface TrailDay {
  roll: number | null
  modifier: number
  rerolls: number
  sparksSpent: number
  freeReroll: boolean
}

export interface TrailData {
  /** False before migration 009: rolls and perks are off. */
  enabled: boolean
  /** log_date → that day's state. */
  days: Record<string, TrailDay>
}

/**
 * What the client may know about the companion. Heart arrives as a coarse
 * band (1–5) only; the acts behind it stay on the server.
 */
export interface CompanionData {
  name: string
  heartBand: 1 | 2 | 3 | 4 | 5
  /** Trinkets found, oldest first. */
  trinkets: { key: string; foundAt: string }[]
  /** False before migration 007: gifts and renaming are off. */
  enabled: boolean
}
