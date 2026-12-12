# Project Status

## Current Version: 0.10.0

**Status: In Development: 0.6.0 (Phase 3a, program modes and visual pass) is live on `main` with migrations up to 008 applied. 0.7.0 (Phase 3b) is live with migration 009 applied. 0.8.0 (Phase 3c, trials, deeds, summaries) is in review; it needs no migration (2026-12-12).**

---

## What's Working

| Feature | Status | Notes |
|---|---|---|
| Sign up / Sign in | ✅ Done | Supabase email/password auth |
| Demo mode | ✅ Done | Full UI without account, no data saved |
| Core Pillars (5 sliders) | ✅ Done | Colors, save button, timestamp |
| Morning Habit Stack | ✅ Done | 3 habits with Yes/No toggles |
| Evening Habit Stack | ✅ Done | 8 habits, cook meal count, step count field |
| Daily Score (live) | ✅ Done | Debounced save, optimistic UI |
| Evening Reflection | ✅ Done | Saves on button press |
| End of Week Recap | ✅ Done | Auto-opens Fridays, manual open any day |
| Streaks | ✅ Done | Current + best per habit |
| Core Pillar Line Chart | ✅ Done | Recharts, 4 time range options |
| Activity Heatmap | ✅ Done | 12-week CSS grid |
| Data Table | ✅ Done | Sort, filter by date, inline cell edit |
| AI Insight Card | ✅ Done | Gemini; needs `GEMINI_API_KEY` in `.env.local` |
| Quests, XP, levels | ✅ Done | Needs migration 004 |
| Streaks + streak freezes | ✅ Done | Derived from completion history |
| 66-day program: Normal, Last Stand, Hard Mode v2 | ✅ Done | One active program at a time; needs migration 008 |
| Custom habits in Supabase | ✅ Done | localStorage habits imported once |
| Garmin step sync | ✅ Done | Needs `GARMIN_EMAIL` / `GARMIN_PASSWORD` |
| Offline quest ticks | ✅ Done | IndexedDB queue, replayed on reconnect |
| Local day (user's time zone) | ✅ Done | `profiles.timezone`, else the `tz` cookie |
| Hero sheet: attributes, mastery, rank | ✅ Done | Needs migration 006 |
| Sworn Foes + Home Grounds | ✅ Done | Bonus XP stored at completion |
| HUD modes + text size | ✅ Done | Saved on `profiles` |
| Karma card | ✅ Done | Six poses in `public/karma/` |
| Pet Karma, hidden Heart | ✅ Done | Five responses, one per Heart band |
| Bond tricks + gifts | ✅ Done | Needs migration 007 for gifts and renaming |

---

## Required Before First Real Use

- [x] **Run Supabase SQL** — create the 4 database tables (see `README.md` for the SQL block)
- [x] **Run `supabase/migrations/004_game_loop.sql`** — applied and re-run on 2026-12-12 (11 habits, 139 completions). Re-run once more just before deploying 0.3.0 if habits are ticked on the live 0.2.0 app in the meantime; it skips rows already copied
- [x] **Run `supabase/migrations/005_profiles.sql`** — applied 2026-12-12
- [x] **Run `supabase/migrations/006_character.sql`**: applied 2026-12-12
- [ ] **Run `supabase/migrations/007_companion.sql`**: safe to apply before or after deploying 0.5.0
- [ ] **Add `GEMINI_API_KEY`** to `.env.local` for AI insights and trip images (optional)
- [ ] **Add `GARMIN_EMAIL` / `GARMIN_PASSWORD`** for step sync (optional)

---

## Known Limitations

- **Visualize tab in demo mode** shows empty charts (no seed data — by design)
- **Garmin** step sync uses one account's credentials from env vars; no Apple Health support
- **AI insight** is cached once per day — "Regenerate" deletes the cache and re-calls Gemini
- **Data table** shows all habit columns but only the first 5 habit emoji columns to keep it readable on mobile
- **Offline** — only quest ticks are queued offline (IndexedDB) and replayed on reconnect. Pillars, reflections, habit edits and programs still need a connection

---

## Next Stage: Motivation Game (PRD)

Scope and decisions are in [`docs/game-design-decisions.md`](game-design-decisions.md).

- [x] Phase 1: Character (0.4.0)
- [x] Phase 2: Companion (0.5.0)
- [x] Phase 3a: Hard Mode v2 (drop and recover) and Last Stand (6 lives)
- [x] Phase 3b: daily roll and Sparks, perks (0.7.0; migration 009)
- [x] Phase 3c: Weekly Trial and Trophies, deeds, end-of-day summary, season recap (0.8.0)
- [ ] `app/dashboard/actions.ts` is now over 700 lines. Split it into `actions/` modules (habits, quests, profile, logs).

---

## Potential Next Steps

### Short Term
- [ ] Mobile-responsive polish for the data table
- [ ] Notification / reminder system (browser push or email)
- [ ] Dark mode toggle
- [ ] Export data as CSV from the Data Table

### Medium Term
- [ ] Custom habit creation (add/remove/rename habits beyond the default set)
- [ ] Goal setting — set a target weekly frequency per habit
- [ ] Weekly email digest with the AI narrative
- [ ] Onboarding flow for new users

### Long Term
- [ ] Apple Health integration via a companion iOS shortcut
- [ ] Shared accountability — invite a friend to see your streaks
- [ ] Historical year-in-review summary
- [ ] Mobile PWA (installable on phone home screen)

---

## Tech Debt / Improvements

- The data table only shows 5 habit columns — add a horizontal scroll or column toggle
- `CorePillarsSection` manages its own `useState` for the note; could be unified with the parent `formState` in `IntegrateTab`
- `EveningReflectionSection` has its own save button — could be absorbed into the debounce auto-save pattern used by habits
- Add error boundaries around the AI insight card and charts so failures degrade gracefully
- Add loading skeletons to the Integrate tab on initial page load

---

## Environment Setup Checklist

```bash
# 1. Install dependencies (already done)
npm install

# 2. Configure .env.local
NEXT_PUBLIC_SUPABASE_URL=https://dzjnlzgjpbfvwbidfgvl.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_...
GEMINI_API_KEY=...                     # optional
GARMIN_EMAIL=...                       # optional
GARMIN_PASSWORD=...                    # optional

# 3. Run Supabase SQL (see README for the full block)

# 4. Start dev server
npm run dev
```
