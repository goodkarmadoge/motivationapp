# CLAUDE.md — Daily Habit Tracker

## Project Goal

A personal productivity web app that motivates daily habit adherence by breaking goals into trackable habits and Core Pillar scores. Users complete habits as daily quests that earn XP, rate their wellbeing across 5 dimensions, and visualise trends over time. AI (Google Gemini) surfaces correlations between habits and outcomes.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16, App Router, TypeScript |
| Styling | Tailwind CSS 4, "Life RPG": ink `#0B0A09`, ember orange `#FF6B1A` for XP/level/rank, bone `#F3EAD8` for titles, one accent per domain, pillar and trait (`lib/palette.ts`); Archivo (wide, heavy) for titles and big numbers, JetBrains Mono for labels, Inter for body |
| Auth + Database | Supabase (Postgres + RLS) |
| Charts | Recharts |
| AI | Google Gemini (`@google/generative-ai`) — insights and trip images |
| Health Data | Garmin Connect (`garmin-connect`) — daily step count |
| Tests | `node:test` via `tsx` |
| Deployment | Vercel |

## Key Commands

```bash
npm run dev      # Start dev server → http://localhost:3000
npm run build    # Production build (run before deploying)
npm run lint     # Lint check
npm test         # Unit tests (lib/*.test.ts: game and character rules, dates, offline queue)
npm run start    # Run production build locally
```

## Environment Variables

```bash
# Required
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...

# Optional — AI insights and trip images (Gemini)
GEMINI_API_KEY=...

# Optional — Garmin step sync
GARMIN_EMAIL=...
GARMIN_PASSWORD=...
```

## Project Structure

```
app/
├── dashboard/
│   ├── page.tsx          # Entry point — loads today's log, renders DashboardShell
│   └── actions.ts        # All Supabase server actions (upsert, fetch)
├── (auth)/               # Sign-in, sign-up pages + server actions
├── api/
│   ├── ai-insight/       # GET cached / POST generate Gemini insight
│   ├── trip-image/       # Gemini-generated trip images
│   ├── goal-note/        # Per-day goal notes
│   ├── demo/start|stop   # Sets/clears demo_mode cookie
│   └── health/           # Health check

components/
├── dashboard/            # Shell, header, tab nav, useLocalDay (tz cookie + midnight rollover)
├── habits/               # Quests tab: day header, Hero banner, quest cards/sections, Create Habit sheet, Garmin banner
├── game/                 # LevelBar, Hud, KarmaCard, ProgramCard, XpToast, useGame, useCharacter, useCompanion, ambient lines
├── hero/                 # Hero tab: character, Your Rating (traits), Sworn Foe, Home Ground, companion, mastery, settings
├── core-scores/          # Core Pillar scoring tab
├── goals/                # Goals, journal, reflection, Week Recap
├── integrate/            # Older Integrate tab pieces (Week Recap still used)
└── visualize/            # Charts, Streaks, Heatmap, Data Table, AI card

lib/
├── habits.ts             # Habit/pillar constants, score calculator, local-date utils
├── game.ts               # Game rules (XP, levels, streaks, freezes, program modes) — pure
├── character.ts          # Attributes, mastery, season rank, quest bonuses, Karma's mood — pure
├── companion.ts          # Heart band, pet responses, Bond tricks, gifts, ambient lines — pure
├── trailcraft.ts         # Daily d20 roll, Sparks, Trailcraft perks — pure
├── deeds.ts              # Weekly Trials, Trophies, tiered deeds, season recap, day XP lines — pure
├── palette.ts            # Colour system: domain, time-of-day, attribute and ring colours
├── quests.ts             # Built-in habit seeds + mapping to legacy daily_logs columns
├── ai.ts                 # Gemini SDK — prompt builder + response parser
├── garmin-connect.ts     # Garmin step fetch
├── offline-queue.ts      # IndexedDB queue for quest ticks (offline writes)
├── supabase.ts           # Supabase client (browser, server, middleware)
└── utils.ts              # cn() helper

types/
├── habit.ts              # DailyLog, WeeklyLog, AiInsight, HabitDefinition, etc.
└── game.ts               # Habit, Program, GameState, GameData, etc.

docs/
├── architecture.md       # System design and data flow
├── changelog.md          # Version history
├── project-status.md     # Current status and next steps
└── game-design-decisions.md  # Decisions on the next-stage game PRD; Karma art
```

## Database Tables

| Table | Purpose |
|---|---|
| `daily_logs` | One row per user per day — built-in habit booleans, pillar scores, daily score |
| `weekly_logs` | One row per user per week — end-of-week recap |
| `ai_insights` | Cached Gemini responses keyed by user + date |
| `goal_notes_daily` | Per-day notes on goals |
| `habits` | Every habit (built-in and custom), with `active_from` / `archived_on`, `domain`, `tags`, `optional` (006) |
| `habit_completions` | One row per habit per day — done, count, XP awarded |
| `programs` | 66-day program runs; `mode` normal / hard / last_stand and `lives` (008) |
| `daily_quest_summary` (view) | Per-day quest count (optional quests excluded) and XP, read by the game rules |
| `profiles` | One row per user: `timezone` (005); `class`, `sworn_foes`, `home_grounds`, `hud_mode`, `text_scale` (006); `companion_name` (007); `perks`, `perks_respec_on` (009) |
| `unlocks` | Things found or earned once (007): trinkets, one-off deeds, Trophies (`trophy:<week start>`, meta: trial, claim day, XP) |
| `daily_state` | Random or one-off results of a day, stored once: gift roll (007); d20 `roll`, `roll_mod`, `rerolls`, `sparks_spent`, `free_reroll` (009); later rests |

`google_fit_tokens` is left over from the removed Google Fit sync and is unused.

All tables have RLS enabled — users only access their own rows.

## Core Concepts

### Dates
A day is the user's **local** calendar day (`YYYY-MM-DD`), never the UTC date.
- Browser: `todayISO()` (no argument) from `lib/habits.ts`.
- Server: `todayISO(tz)` with `profiles.timezone`, else the `tz` cookie (`TZ_COOKIE`); `useLocalDay` on the dashboard sets both. Server Actions take `today` from the client.
- Date maths on `YYYY-MM-DD` strings: `addDays` / `diffDays` in `lib/game.ts`, `weekStartISO` in `lib/habits.ts`. Don't use `toISOString().slice(0, 10)` for a calendar day.

### Daily Score
- `daily_score` = sum of the 5 Core Pillar scores (1–5 each), **max 25** (`calculateDailyScore`).
- `upsertDailyLog` recomputes it only when a write includes a pillar field, scoring the stored row with the new values on top. Other writes (step sync, reflection) leave it as stored.

### Game Loop
Habits are daily quests that earn XP, with levels, streaks, streak freezes, a 66-day program and its modes (see `docs/changelog.md` 0.3.0 and 0.6.0).
- Program modes: **Normal** (half the bar, freezes), **Last Stand** (half the bar, no freezes, 6 lives; at zero the run falls), **Hard Mode** (every quest; a miss drops 50 XP that hitting the bar the next day wins back, and the run goes to day 1). Lives left and drops are derived, never stored.
- Rules live in `lib/game.ts` (`RULES` holds every number) and are pure functions of `habits`, `daily_quest_summary` and `programs`. XP, level, streak and program day are never stored, only derived.
- Built-in habits have a `legacy_key` and are written to both `habit_completions` and their `daily_logs` column. `daily_logs` still feeds Insights.
- Change a rule → update `lib/game.test.ts` and run `npm test`.
- Character rules (the six D&D abilities STR, DEX, CON, INT, WIS, CHA — scores 8–20 from the last 66 days, with the D&D modifier and a weekly ▲ — plus Bond (1–20) for Karma's gifts, per-quest streaks, mastery, rank, Sworn Foe / Home Ground bonuses, Karma's mood) live in `lib/character.ts` (`CHARACTER` holds the numbers). Bonus XP is added to `xp_awarded` when a quest is completed. Change a rule → update `lib/character.test.ts`.
- Companion rules live in `lib/companion.ts` (`COMPANION` holds the numbers). Heart is derived from lifetime acts on the server; only its band (1–5) is sent to the client and it is never shown as a number. Random results (gifts) are rolled once on the server and stored in `daily_state`. Change a rule → update `lib/companion.test.ts`.
- Trailcraft rules live in `lib/trailcraft.ts` (`TRAILCRAFT` holds the numbers, `PERKS` the perks). The day's d20 is rolled on the server and stored once in `daily_state`; its bonus XP goes into `xp_awarded` (quests already done are re-paid after a roll). Sparks held are derived from completions minus `sparks_spent`. Perk points are level − 1; perks tune `computeGameState` via `tuning`. Change a rule → update `lib/trailcraft.test.ts`.
- Deeds and Weekly Trials live in `lib/deeds.ts` (`DEEDS_RULES`, `TRIALS`, `TIERED_DEEDS`). One trial a week, picked from a fixed list by the week start. Tiered deeds and the season recap are derived; only claimed Trophies and one-off deeds are stored (`unlocks`). Trophy XP counts on its claim day via `computeGameState`'s `extraXp`. Change a rule → update `lib/deeds.test.ts`.
- Optional quests (`habits.optional`, e.g. the Warriors quest) earn XP but don't count toward the day's bar or the streak.
- Tabs: Quests, Hero, Camp (Core Pillars), Chronicle (charts, AI).
- Quest ticks go through an offline queue (`lib/offline-queue.ts`, `useOfflineQuests`): stored in IndexedDB, then sent; replayed on reconnect.

### Visual style (Life RPG)
- Surfaces: `rpg-card` (page sections), `rpg-tile` (small tiles), `rpg-label` (mono spaced capitals), `rpg-hint` (one-line mono hint), `rpg-title` (wide heavy display), `rpg-chip` (boxed chip with a hard offset shadow), all in `app/globals.css`. Use these instead of new border/background mixes.
- Shared pieces: `SectionHeading`, `Segmented` (boxed tabs: picked one filled bone), `Bar` (progress, smooth or segmented; use bars, not rings), `SceneArt` (painted backdrop) in `components/ui`. Quests are wide cards with painted art (`lib/quest-art.ts`, `public/quests`), a streak badge, a meta row and a square check box.
- Motion: `animate-toast-drop` (XP card), `animate-level-pop` (level numeral, `level-numeral` style), `animate-ember`, `animate-tag-bump`; quest ticks use `QuestBurst` (`check-pop`, `check-pulse`, `spark`, `xp-float`, `card-sweep`) and `quest-leave`; a finished block `section-flare`; the day's moments `DayCelebration` (`ember-rise`, `stamp-in`). All in `app/globals.css`, all off under reduced motion.
- Art in `public/quests` and `public/art` is generated with Higgsfield in one style: moody painted anime, ember-orange light, near-black shadows, subject on the right, the left third dark. 960×540 WebP.
- Brand: Karma's head (`public/brand/mark.svg`, from a Higgsfield vector concept) via `MotivationLogoMark` / `MotivationWordmark`. App icons in `public/icons/v2` (any, maskable, apple-touch, favicon-32) and `public/favicon.svg` are rendered from `public/brand/icon-v2-*.svg`: Karma's head in ink and bone on an ember tile. If the icon changes, render it to a new folder (`v3`) and update `manifest.json` and `app/layout.tsx`, so installed apps fetch it afresh.

### Colors
Domain accents (quest cards, attribute bars) come from `lib/palette.ts` and match the pillar colours below: Kitchen (`hearth`) amber, Gym (`court`) rose, Outdoors (`trail`) emerald, Work (`desk`) violet, Mind (`stillness`) sky, Social (`company`) pink, Fandom (`devotion`) gold. Users see the plain names (`DOMAINS` in `lib/character.ts`); the keys in brackets are stored in `habits.domain` and stay as they are. Ember `#FF6B1A` (`EMBER`, also exported as `GOLD`) is XP, levels and rank. Use `habitColor()` / `alpha()` rather than new hex values.

#### Core Pillar Colors
```
Happy     → amber   (#f59e0b)
Healthy   → emerald (#10b981)
Growth    → violet  (#8b5cf6)
Grounded  → sky     (#0ea5e9)
Motivated → rose    (#f43f5e)
```

### Demo Mode
Visit `/sign-in` → "Try demo without an account" → sets `demo_mode=1` cookie → full UI works, nothing saves to Supabase. Exit via the banner link.

## Coding Standards

- TypeScript for all files — no `any` unless unavoidable
- Components in `/components` with PascalCase names
- Tailwind CSS only — no separate CSS files
- Server Actions in `app/dashboard/actions.ts` for all DB writes
- Client components (`'use client'`) only where interactivity requires it
- Keep components under 200 lines; split if larger

## Files Not to Change Without Good Reason

- `middleware.ts` — auth middleware
- `lib/supabase.ts` — Supabase client setup
- `next.config.ts` — Next.js config
- `.env.local` — never commit

## Deployment Checklist

1. `npm run build` — fix all errors
2. Push to GitHub
3. Deploy to Vercel
4. Set all env vars in Vercel dashboard (Settings → Environment Variables)
5. Run SQL migrations in Supabase if schema changed
