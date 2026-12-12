# Architecture

## Overview

A Next.js 16 App Router application with server-side auth, Supabase Postgres storage, and client-side React state for real-time habit tracking. The dashboard is split into two tabs: **Integrate** (data input) and **Visualize** (trends and insights).

## System Diagram

```
Browser
  │
  ├── /sign-in or /sign-up     → Supabase Auth
  │
  └── /dashboard               → DashboardShell (Client Component)
        ├── Tab: Integrate      → IntegrateTab
        │     ├── CorePillarsSection   → upsertDailyLog (Server Action)
        │     ├── HabitStackSection    → upsertDailyLog (Server Action, debounced 800ms)
        │     ├── EveningReflection    → upsertDailyLog (Server Action)
        │     └── WeekRecapSection     → upsertWeeklyLog (Server Action)
        │
        └── Tab: Visualize      → VisualizeTab
              ├── AiInsightCard  → POST /api/ai-insight → Gemini API
              ├── StreakSection  → computed client-side from logs
              ├── PillarChart    → Recharts LineChart
              ├── HabitHeatmap   → CSS grid
              └── DataTable      → inline edits → upsertDailyLog
```

## Data Flow

### Write Path (Habit Toggle)
```
User taps Yes on habit card
  → HabitCard.onChange() fires
  → IntegrateTab updates formState optimistically (instant)
  → DailyScoreBanner re-renders with new score
  → 800ms debounce timer resets
  → [800ms] upsertDailyLog(date, fields) Server Action
      → calculateDailyScore() recomputes daily_score
      → supabase.from('daily_logs').upsert(...)
      → returns confirmed row
  → IntegrateTab syncs state with server values
```

### Read Path (Visualize Tab)
```
User switches to Visualize tab
  → VisualizeTab mounts
  → getDateRange() + getAllLogs() Server Actions called in parallel
  → logs array flows to:
      StreakSection  → computeStreaks() utility
      PillarChart    → buildPillarChartData() maps to Recharts shape
      HabitHeatmap   → intensity() maps daily_score to CSS class
      DataTable      → raw rows, filtered/sorted client-side
```

### AI Insight Path
```
AiInsightCard mounts
  → POST /api/ai-insight { date }
      → Check ai_insights table for cached result
      → Cache hit: return immediately
      → Cache miss:
          → getLast30Days(date) from Supabase
          → buildHabitPrompt(logs) → CSV-formatted prompt
          → Google Gen AI SDK (@google/generative-ai): gemini-2.5-flash
          → parseAiResponse() → { correlation_text, predicted_pillars, weekly_narrative }
          → INSERT into ai_insights (cached for the day)
          → Return JSON
  → Render three sections + predicted pillar bar chart
```

### Garmin Path (Step Count)
```
Credentials: GARMIN_EMAIL / GARMIN_PASSWORD env vars (server only)

GarminBanner (Habits tab) → syncStepsFromGarmin(today)   [Server Action]
  → lib/garmin-connect.ts: fetchGarminStepsForDate(date) via `garmin-connect`
  → upsertDailyLog(date, { habit_step_count, habit_step_source: 'garmin', habit_10k_steps? })
      (no pillar fields, so daily_score is left as stored)
  → steps >= 10000: setQuestCompletion(10K Steps habit) → habit_completions + daily_logs
```

### Local Day
```
Browser: useLocalDay (dashboard shell)
  → writes tz cookie (IANA zone); signed in: saveProfileTimeZone → profiles.timezone
  → router.refresh() when the rendered day ≠ local day (first visit, local midnight, tab refocus)
Server: dashboard page → today = todayISO(profiles.timezone ?? tz cookie ?? server zone)
Client → Server Actions pass `today` explicitly.
```

## Authentication

- Supabase Auth with Google OAuth (client-side PKCE flow)
- Session managed via httpOnly cookies (`@supabase/ssr`)
- Middleware (`proxy.ts`) refreshes session on every request and redirects unauthenticated users away from `/dashboard`
- Demo mode: `demo_mode=1` cookie bypasses auth check; no DB reads or writes occur

## Database Schema

### `daily_logs`
One row per `(user_id, log_date)`. Stores all 11 habit booleans, 5 pillar scores (1–5), reflection text, and computed `daily_score`. RLS: users see only their own rows.

### `weekly_logs`
One row per `(user_id, week_start_date)` (Monday). Stores 4 end-of-week Y/N questions and free text.

### `ai_insights`
One row per `(user_id, insight_date)`. Caches Gemini's JSON response so the API is only called once per day. Can be invalidated via the "Regenerate" button (deletes the row, then re-fetches).

### `habits`, `habit_completions`, `programs`, `daily_quest_summary` (migration 004)
Habits as rows (built-in and custom), one completion row per habit per day with the XP fixed at completion, 66-day program runs, and a per-day summary view the game rules read. Built-in habits are mirrored into their `daily_logs` column.

### `profiles` (migration 005)
One row per user. Holds `timezone` (IANA) so the server knows the user's local day.

### `google_fit_tokens`
Unused. Left over from the removed Google Fit sync.

## Score Calculation

```typescript
daily_score = sum of the 5 Core Pillar scores (1–5 each)         // max 25
```

`upsertDailyLog` recomputes it only when a write includes a pillar field, scoring the stored row with the new values on top. Habit XP is separate (see `lib/game.ts`).

## Key Design Decisions

| Decision | Rationale |
|---|---|
| Server Actions over API routes for DB writes | Simpler auth propagation; no extra fetch boilerplate |
| 800ms debounce on habit saves | Avoids a Supabase call per keystroke/click; still feels instant |
| AI response cached per day | Gemini call is slow (~2s); daily insights don't need real-time freshness |
| Recharts over D3 | React-native API; much less code for standard chart types |
| CSS grid heatmap over SVG | Simpler, easier to style with Tailwind, no viewBox arithmetic |
| Distinct Core Pillar colors, B&W elsewhere | PRD requirement; keeps UI minimal while making pillar data scannable |
