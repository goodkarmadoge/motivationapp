# Motivation

Track your habits. Build your life.

A personal habit tracking app built with Next.js, Supabase, and Tailwind CSS. Dark, minimal UI optimized for Android mobile.

## Features

- **Daily Quests** — Habits as quests that earn XP, with levels, streaks, streak freezes, a 66-day program and Hard Mode
- **Core Scores** — Rate 5 life pillars (Happy, Healthy, Growth, Grounded, Motivated) on a 1–5 scale for a daily score out of 25
- **AI Insights** — Weekly narrative and pillar predictions powered by Google Gemini
- **Garmin step sync** — Pulls the day's step count and completes the 10K Steps quest
- **Insights** — Streak tracking, pillar charts, habit heatmap, and data table
- **Demo Mode** — Try the full app without an account
- **Mobile-first** — Fixed bottom nav, optimized for Android viewport

## Stack

- [Next.js 16](https://nextjs.org) — App Router, Server Actions
- [Supabase](https://supabase.com) — Auth, Postgres, Row Level Security
- [Tailwind CSS v4](https://tailwindcss.com)
- [Google Gemini](https://ai.google.dev) — AI insights (`gemini-2.5-flash`) and trip images
- [Garmin Connect](https://www.npmjs.com/package/garmin-connect) — step sync

## Getting Started

```bash
npm install
npm run dev
```

Copy `.env.local.sample` to `.env.local` and add your keys:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
GEMINI_API_KEY=        # optional: AI insights and trip images
GARMIN_EMAIL=          # optional: step sync
GARMIN_PASSWORD=       # optional: step sync
```

Then run the SQL files in `supabase/migrations/` in order (Supabase Dashboard → SQL Editor). They are safe to re-run.

```bash
npm test         # unit tests for the game rules and dates
npm run lint
npm run build
```
