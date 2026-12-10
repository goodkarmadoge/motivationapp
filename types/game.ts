export type TimeOfDay = 'morning' | 'afternoon' | 'evening'
export type QuestType = 'yes-no' | 'count'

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

export interface Program {
  id: string
  user_id?: string
  name: string
  start_date: string
  length_days: number
  hard_mode: boolean
  status: ProgramStatus
  ended_on: string | null
}

export interface ProgramProgress {
  id: string
  name: string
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
}

export interface GameState {
  totalXp: number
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
}

export interface GameData {
  habits: Habit[]
  summaries: SummaryMap
  programs: Program[]
  dayCompletions: DayCompletions
}
