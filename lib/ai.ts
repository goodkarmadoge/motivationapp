import Anthropic from '@anthropic-ai/sdk'
import type { DailyLog, PillarKey } from '@/types/habit'
import { ALL_HABITS, HABIT_BOOLEAN_KEYS } from '@/lib/habits'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export interface AiInsightPayload {
  insight_headline: string
  findings: string[]
  text_analysis: string
  predicted_pillars: Record<PillarKey, number>
  weekly_narrative: string
  // kept for backwards-compat with cached rows
  correlation_text?: string
}

export function buildHabitPrompt(logs: DailyLog[]): string {
  const header = ['Date,Happy,Healthy,Wealthy,Grounded,Motivated,HabitsCompleted,DailyScore,Reflection']
  const rows = logs.map((l) => {
    const habitsCount = HABIT_BOOLEAN_KEYS.filter((k) => !!(l[k as keyof DailyLog])).length
    const reflection = (l.evening_reflection ?? '').replace(/,/g, ';').replace(/\n/g, ' ')
    return [
      l.log_date,
      l.pillar_happy ?? '',
      l.pillar_healthy ?? '',
      l.pillar_wealthy ?? '',
      l.pillar_grounded ?? '',
      l.pillar_motivated ?? '',
      habitsCount,
      l.daily_score,
      reflection,
    ].join(',')
  })

  const todayLog = logs[logs.length - 1]
  const todayHabits = todayLog
    ? ALL_HABITS.filter((h) => !!(todayLog[h.key as keyof DailyLog])).map((h) => h.label)
    : []

  const reflections = logs
    .filter((l) => l.evening_reflection && l.evening_reflection.trim().length > 0)
    .map((l) => `${l.log_date}: "${l.evening_reflection}"`)
    .join('\n')

  return `Here are my last ${logs.length} days of habit and wellness data:

${[...header, ...rows].join('\n')}

${reflections.length > 0 ? `Recent journal reflections:\n${reflections}\n` : ''}
Today's completed habits so far: ${todayHabits.length > 0 ? todayHabits.join(', ') : 'None yet'}

Analyze the data and respond ONLY with valid JSON matching this exact structure:
{
  "insight_headline": "<One punchy sentence — the single most important pattern found (max 12 words)>",
  "findings": [
    "<Specific data-backed finding with numbers e.g. '4/7 gym days → Motivated avg 4.3 vs 2.6 on rest days'>",
    "<Second finding correlating a habit or journal theme with a pillar score>",
    "<Third finding, ideally referencing something from the journal text if available>"
  ],
  "text_analysis": "<1-2 sentences: what themes appear in the journal text and how they correlate with scores. If no journal entries, say so briefly.>",
  "predicted_pillars": {
    "happy": <number 1-5 to one decimal>,
    "healthy": <number 1-5 to one decimal>,
    "wealthy": <number 1-5 to one decimal>,
    "grounded": <number 1-5 to one decimal>,
    "motivated": <number 1-5 to one decimal>
  },
  "weekly_narrative": "<2-3 sentence editorial summary of this week — what's working, what pattern to watch, one concrete next action>"
}`
}

export function parseAiResponse(text: string): AiInsightPayload {
  const match = text.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('No JSON found in AI response')
  return JSON.parse(match[0]) as AiInsightPayload
}

export async function generateInsight(logs: DailyLog[]): Promise<AiInsightPayload> {
  const prompt = buildHabitPrompt(logs)

  const message = await anthropic.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: 'You are a personal productivity coach. Analyze habit tracking data to find precise, data-backed patterns. Reference actual numbers from the data. When journal text is available, identify themes and correlate them with pillar scores. Always respond with valid JSON only — no preamble, no markdown code fences.',
    messages: [{ role: 'user', content: prompt }],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : ''
  return parseAiResponse(text)
}
