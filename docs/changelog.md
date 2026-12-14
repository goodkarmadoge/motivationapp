# Changelog

All notable changes to this project are documented here.

---

## [0.13.2] — 2026-12-14

### Changed
- **Plain names for quest areas.** The fantasy domain names were never explained, so they now read Kitchen (was Hearth), Gym (Court), Outdoors (Trail), Work (Desk), Mind (Stillness), Social (Company) and Fandom (Devotion). This covers the ability descriptions, Home Ground, roll modifiers ("Kitchen set"), the "Kitchen Week" trial and the "Home Cook" deed (was Hearthkeeper). Only the names changed: the stored keys (`hearth`, `court`…) are the same, so no data changed.

---

## [0.13.1] — 2026-12-13

### Fixed
- **The d20 could spin forever.** The roll was saved, but the card waited on an answer that never came back. A roll now gives up after 12 seconds with "No answer from the trail. Tap to try again." Rolling again is safe, because a second roll returns the stored one. On the server, quests already done are re-paid in parallel, so a full day no longer slows the roll.
- **"Failed to fetch" after a deploy.** A page left open while a new version deploys calls server actions the server no longer has. The roll and quest ticks now spot this (`lib/stale-client.ts`) and reload once, at most once a minute and only when online. Quest ticks stay in the offline queue and replay after the reload instead of being dropped.
- **The service worker no longer caches page data** (React Server Component payloads). It had served them cache-first, so a refresh or a date change could show an old day or an old build. Cache `motivation-v6`.

### Changed
- **The die rolls:** it tumbles through faces for at least ~0.65s, then lands with a pop on the result, instead of spinning. It stays still under reduced motion.

---

## [0.13.0] — 2026-12-13

A new app icon, and the Hero's traits become the six D&D abilities.

### Changed
- **App icon:** Karma's head in ink and bone on an ember tile replaces the purple circle Android showed. The icons live at new paths (`/icons/v2/`), the manifest has an `id`, and the service worker fetches the manifest from the network, so an installed app picks the new icon up on its next update check.
- **Six D&D abilities replace the five traits:** Strength (Court: the gym and sport; gym weeks), Dexterity (Trail: walks and steps; pickleball and cardio weeks), Constitution (Hearth quests and water), Intelligence (Desk: deep work and reading), Wisdom (Stillness, reading, evening reflections) and Charisma (Company, social and hosted weeks, game days followed). Each scores **8 to 20** (20 is max) from how steadily you fed it over 66 days, with its D&D modifier (8 → −1, 20 → +5).
- **Hero: "Ability Scores"** in place of "Your Rating": each ability's abbreviation and name, a 12-block bar from 8 to 20, the score and modifier, and ▲ for quests that fed it this week. The All-time/Form toggle is gone. The Quests banner shows all six (STR … CHA), and the XP card names the ability a quest fed with its score and modifier.

---

## [0.12.0] — 2026-12-13

Completion motion: ticking a quest, finishing a block and finishing the day each get their own moment.

### Added
- **Tick a quest:** the check box presses in and springs back as the tick draws, a square pulse and ten sparks (ember, bone and the quest's colour) burst from it, "+N XP" floats up, a band of light crosses the card and the progress line fills. A short haptic tap where the phone supports it. Raising a count (2 or 3 cups) replays it.
- **Leaving To-dos:** a ticked quest stays on the To-dos list for about a second while it celebrates, then slides right and folds away, taking its gap with it, instead of vanishing.
- **Finish a block:** when Morning, Afternoon or Evening is all done, a glow runs along its heading line.
- **Finish the day:** the first time today counts, and again when every quest is done, embers rise from the foot of the screen and a stamp lands in the middle ("Today counts" / "Perfect day", with the program day or streak), then fades. It never blocks taps.
- Every animation is off (or a plain fade) under reduced motion.

---

## [0.11.0] — 2026-12-12

Motion and the Hero banner, after Derek's screen recording of the reference app.

### Added
- **Hero banner on Quests,** under the day line: the Ranger (a new painted bust with breathing embers, Higgsfield), the level as a big bone numeral with an ink-and-ember extrusion, a 12-block XP bar, "N XP to Lvl X", an ember "+N today" tag (quest XP plus today's streak, milestone and perfect-day bonus), the five traits' form with small bars, and the rank. Tap › to open the Hero sheet.
- **Level up:** when the level rises, "Level up" lights under the name, the numeral pops in and the card glows for a few seconds.
- **XP card:** the old pill is now a bone card that drops from the top, counts the total XP up, shows the change (or "Level N!") and names the trait the quest fed with its new rating, then lifts away. Reduced-motion users get a plain fade.
- `todayBonusXp` rule (with a test). A second bust (`ranger-bust-alt.webp`) is saved for a later look choice.

---

## [0.10.0] — 2026-12-12

A "Life RPG" look and a new set of stats, after Derek's reference screens.

### Changed
- **Five traits replace the seven attributes:** Wisdom (Stillness quests, reading, evening reflections), Confidence (Company quests, social and hosted weeks, game days followed), Strength (Court and Trail quests, gym and cardio weeks), Discipline (Hearth quests; cooking counts extra) and Focus (Desk quests). Each has an **all-time rating** (10 a point, never goes down), a **▲ gain** for the last 7 days and a **form** score 1–20 over 66 days (the old scale). Bond is no longer shown as a stat; it still drives Karma's gift luck. Devotion (the Warriors quest) now feeds Confidence.
- **Hero: "Your Rating" sheet** in place of the radar: an orange level block, XP earned, a 20-segment XP bar, then the five traits as big numbers with their weekly gain. Toggle between all-time rating and form; tap a trait for what feeds it.
- **Quests:** a "DAY n / 66" header (the program day, or the streak without a program), chips for streak, trophies and XP, and To-dos / Done tabs. Quests are wide cards with the quest's icon as art, a streak badge, a meta row (time, XP, count) and a square check box, with progress along the foot. The rings, day summary, Karma, roll and trial cards now sit under the list.
- **Look:** ink black with ember orange for XP and level, bone-white titles in wide heavy Archivo, mono capitals for labels, boxed tabs and chips with hard offset shadows. The paper grain and serif are gone. The Karma logo and icons stay.
- New `habitStreak` rule (days in a row per quest).
- **Quest art:** every built-in quest has its own painted scene (made with Higgsfield, `public/quests/*.webp`, about 25 KB each), faded into the card from the right; custom quests take their domain's scene (`lib/quest-art.ts`).
- **Bars, not rings:** every progress ring is now a bar (`components/ui/Bar`, smooth or segmented): the header level, the week strip, Today's quests / level / streak, the Ranger card's rank, Mastery, Habit totals and the Weekly Trial. Camp's pillar wheel is now the day score plus five five-block bars. `Ring` is gone.
- **Scene art** (`SceneArt`, `public/art`, Higgsfield): the Ranger and Karma on the Hero tab, a campsite behind Camp's scores and a journal over the Chronicle header. The service worker cache is bumped.

---

## [0.9.1] — 2026-12-12

The field-journal look, carried into the pages 0.9.0 left alone.

### Changed
- **Chronicle:** serif section headings with a one-line hint. The heatmap is now a real calendar (one column per week, Monday at the top, month labels, today outlined, 15 weeks). The pillar chart shows each pillar's average for the window; tap one to bring its line forward and fade the rest. Warm gridlines and tooltip. The trend window is a gold segmented control. The Data Log is now the Ledger: short dates, a score bar, dots for habits, and distinct pillar headers (Growth and Grounded no longer both read "Gro"). The AI card is "Karma's read".
- **Oaths (Hero tab):** goal cards get a serif headline and italic subline, a gold hairline frame and warm gradient; the Oaths / Explore switch uses the same segmented control; reflection and Camp notes are written in serif on a journal tile.
- **Quests:** Morning, Afternoon and Evening headings are a small time-of-day medallion, a serif title and a fading hairline, with the count lit when the block is done.
- New shared pieces: `SectionHeading` and `Segmented` in `components/ui`.

---

## [0.9.0] — 2026-12-12

A full visual overhaul: new logo and app icon, and a "Ranger's field journal" look across the app.

### Changed
- **Logo and app icon:** Karma's head, a black-and-tan Shiba in gold and cream on warm ink (generated as a vector with Higgsfield from six concepts, then refined for small sizes). New favicon (SVG and 32px), PWA icons (192 and 512, plus maskable versions with a safe zone) and an Apple touch icon. The old mountain logo and gradient icons are gone. The service worker cache is bumped so installed apps pick them up.
- **Wordmark:** the mark beside "Motivation" set in Fraunces, on the header, sign-in and loading screens. New tagline: "Your habits are quests. Karma keeps you honest."
- **Field-journal style:** warm ink background (`#0E0C0A`) with faint paper grain; every card is a `journal-card` (hairline gold edge, raised ink); section labels are small serif capitals in faded gold; screen titles (greeting, Ranger, Karma's name, Camp, sign-in) are in the serif. Quest cards, the tab bar and the HUD use the warm ink too.

---

## [0.8.0] — 2026-12-12

Phase 3c of the Motivation Game: Weekly Trials and Trophies, deeds, the end-of-day summary and the season recap. No migration: Trophies and one-off deeds use `unlocks` (007).

### Added
- **Weekly Trial (Quests, today):** one harder optional challenge a week, from a fixed list of eight (Iron Week, Kitchen Week, Long Roads, Deep Work, Still Water, Hearth Week, Clean Sweep, Seven Fires), offered only when you have the quests it needs. A ring fills toward the goal; when it closes, claim a **Trophy** with its flavour text and +30 season XP on the day you claim it.
- **Deeds (Hero):** tiered medallions (I, II, III): Wayfarer (days counted 7/30/100), Unbroken (days in a row 7/21/66), Many Paths (quests 100/500/2000), Hearthkeeper (Hearth quests 25/100/365), Finisher (programs 1/3/5), Trophy Hunter (trophies 1/4/12), plus the hidden one-off "Karma Ate the Map". A Trophy shelf sits under them.
- **End-of-day summary (Quests):** once the day counts, one dismissible card: the day's XP itemised (quests, Sworn Foe, Home Ground, Mastery, trail roll, streak, milestone, perfect day, Trophy), mastery that moved, attributes fed and deeds earned today.
- **Season recap:** when a season ends, one card with days hit, best run, Trophies, top quest, attributes fed and deeds earned. Dismissible on Quests; always at the top of Chronicle.
- `lib/deeds.ts` and `lib/deeds.test.ts` (9 tests).

### Changed
- `computeGameState` takes `extraXp` (Trophy XP by day) and returns `countedDays` and `programsCompleted`.
- The "Karma ate the map" deed now stores the local day it was earned.

---

## [0.7.0] — 2026-12-12

Phase 3b of the Motivation Game: the daily trail roll, Sparks and Trailcraft perks.

### Added
- **Migration `009_trailcraft.sql`:** `profiles.perks`, `profiles.perks_respec_on`; `daily_state.roll_mod`, `daily_state.free_reroll` and a 1–20 check on `roll`. Until it runs, the roll card and perks are hidden and everything else works.
- **Trail roll (Quests, today):** tap Roll for a d20. +1 for each full Home Ground set yesterday and +1 "Rested" if yesterday counted. 10+ pays +3 XP on one quest, 15+ pays +5, 20 (or a natural 20) doubles that quest's XP. A natural 1: Karma ate the map, no bonus, and the deed is kept. The roll is stored once on the server; quests already done that day are re-paid at the new roll.
- **Sparks:** earned by a Sworn Foe quest, each full Home Ground set and the walk with Karma, one each, held up to 4. One Spark buys a re-roll; the modifier stays the same.
- **Trailcraft perks (Hero):** one point a level from level 2. Live now: Deep Pockets (3 freezes), Steady Hand (a free re-roll a week), Long Memory (two days to win back a Hard Mode drop), Pack Leader (Karma's gifts twice as likely). Second Wind, Pathfinder and Keen Nose show as "Soon". One respec a season.
- `lib/trailcraft.ts` and `lib/trailcraft.test.ts` (10 tests).

### Changed
- `computeGameState` takes `tuning` (`maxFreezes`, `recoverDays`) for perks. Hard Mode drops are a list, so with Long Memory two drops can be open at once.
- `rollGift` takes a chance multiplier.

---

## [0.6.0] — 2026-12-12

Phase 3a of the Motivation Game: program modes. A program run is now played in Normal, Last Stand or Hard Mode. Also a visual pass: fewer words, more rings, dots and shapes.

### Added
- **Migration `008_program_modes.sql`:** `programs.mode` (`normal`, `hard`, `last_stand`) and `programs.lives`. Existing Hard Mode runs become `mode = 'hard'`. `hard_mode` stays, kept equal to `mode = 'hard'`.
- **Last Stand:** half the day's quests, no freezes. A missed day costs one of 6 lives. At zero the run has fallen, recorded as "fell on day N", and normal rules apply again. XP is never taken away.
- **Program card:** three start options with their rules; Last Stand shows its lives as hearts; a fallen run offers a new start.

### Changed
- **Hard Mode v2** replaces the flat penalty. A missed day drops 50 XP (never below zero) and the run goes back to day 1. Hitting every quest the next day wins the 50 back. Missing again loses it for good. The card shows a drop that can still be won back.
- `RULES.hardMissPenalty` is now `RULES.hardDropXp`; new `RULES.recoverDays` (1) and `RULES.lastStandLives` (6).
- If migration 008 has not run, programs are read the old way (`hard_mode`) instead of failing; starting a Last Stand run needs the migration.

### Changed: lighter, more visual (Mobbin: Apple Fitness, Garmin Connect, Bevel, Ladder, Cal AI, WHOOP, Tiimo)
- **Header:** wordmark and date, with a level medallion (ring fills with XP), streak flame and freezes. Replaces the big level card and the habits / average-score stats.
- **Quests:** three concentric rings (quests toward the bar, level XP, streak or program day) with a compact legend. Smaller greeting; Create Habit is a round + button.
- **Program card:** pick a mode from three icon tiles, read its one rule, start. A running program is a big day number beside a field of 66 dots (hit, missed, no quests, today, ahead) with Last Stand hearts and a "win it back" chip.
- **Hero:** rank ring around the level; attributes as a seven-point radar; mastery as a grid of rings with level badges; Bond as a track with trick nodes; Satchel as slots; Home Ground as chips.
- **Camp:** a petal wheel of the five pillars with the day's score in the middle; each pillar is one row of five growing dots.
- **Chronicle:** habit totals as a grid of rings in domain colours; shorter AI Insight empty state.
- The legacy banner no longer tells you to run migration 004; it says the game data couldn't load and to refresh.
- `ProgramProgress.marks`: one mark per finished day of the run (`hit`, `miss`, `rest`), for the dot field.

### Tests
- The flat-penalty test is rewritten to drop and recover. New: recovery the next day, a drop lost after two misses, a drop expiring, old rows read as Hard Mode, lives lost, lives reaching zero, Last Stand never taking XP.

---

## [0.5.1] — 2026-12-12

### Fixed
- **Signed-in dashboard stuck in legacy mode** ("XP, streaks and programs are not being saved yet"). This had been happening since 0.4.0. The character history read `weekly_logs.week_start`, but the column is `week_start_date`, so every `getGameData` call failed.
- The thin HUD line at the top was see-through, so the level card showed through it when scrolled. It is now solid, with safe-area padding.

### Changed: visual refresh
The new look draws on habit and fitness trackers (WHOOP, Apple Fitness, Garmin Connect, Gymshark66, Tiimo, timespent).
- **Colour system** (`lib/palette.ts`): one accent per domain, matching the pillar colours.
  - **Quest cards** get a coloured icon tile, a round check and a colour wash when done.
  - **Attribute bars** take the colour of the domain that feeds them.
- **Today rings:** quests toward the day's bar, XP toward the next level, and the streak (or program day).
- **Week strip:** the last seven days as small rings. A tick means the day counted. Tap a day to open it.
- **Morning, Afternoon and Evening** headers are tinted chips with an icon.
- **Floating pill tab bar.** The active tab is highlighted in gold.

---

## [0.5.0] — 2026-12-12

Phase 2 of the Motivation Game: Companion. Karma reacts when you pet her, learns tricks as Bond grows, and sometimes brings a gift by morning.

### Added
- **Migration `007_companion.sql`**
  - `profiles.companion_name`, which defaults to Karma.
  - A new `unlocks` table, for trinkets now and deeds, eggs, soundscapes and trophies later.
  - A new `daily_state` table. It stores the day's gift roll now, and the d20 roll and rests in Phase 3.
  - Both new tables use row-level security, so each user can only reach their own rows. The app works before the migration is run: gifts and renaming are off until it is.
- `lib/companion.ts`, with tests in `lib/companion.test.ts`:
  - **Heart** (hidden): counts lifetime acts that are not quests.
    - Each evening reflection counts once.
    - A weekly recap note, or rating all five pillars on a bad day (sum ≤ 12), counts double.
    - Each un-ticked quest counts once.
    - Heart never falls.
    - Only a band (1–5) reaches the browser, and it is never shown as a number.
  - **Pet the dog:** tap Karma for one of five responses, one per Heart band: a sniff, a slow wag, a lean, a wiggle or a full flop.
  - **Bond tricks:**
    - **Fetch** at Bond 5: gifts become possible.
    - **Scout** at Bond 10: from 18:00, she names tomorrow's first quest.
    - **Guard** at Bond 15: she marks the morning after a freeze saved your streak.
  - **Gifts:** on the first open of a day, if yesterday counted, there is a chance she brought a trinket. The chance is 10% at Bond 5 and rises to 35% at Bond 20. The roll happens on the server, is stored once in `daily_state` and is never repeated. Trinkets don't repeat.
  - **Sunglasses:** shown on the day a 7-day run of Hit 10K Steps lands, and the day after.
  - **Ambient one-liners** after a Heart act: "Something settles.", "The trail feels shorter.", "You showed up anyway. She noticed." and, after un-ticking a past day, "Lighter now."
- **Hero tab: Companion card** with her name (renamable), tricks learned and the next one, and a Satchel of trinkets found.
- Server Actions: `openCompanionDay`, `getHeartBand` and `saveCompanionName`. `getGameData` also returns `companion`.

### Notes
- There are no rests yet (Phase 3), so "yesterday counted" stands in for the evening rest when rolling a gift.
- Freezes were already used automatically. Guard only marks the moment; it doesn't change the rule.

---

## [0.4.0] — 2026-12-12

Phase 1 of the Motivation Game: Character. The hero gets a sheet, attributes, mastery and a season rank, and Karma reacts to the day.

### Added
- **Migration `006_character.sql`**
  - `habits` gains `domain`, `tags` and `optional`. Built-in habits are given domains.
  - Each user gets an optional quest, "Watched or followed the Warriors" (Devotion). It earns XP but does not count toward the day's bar or the streak.
  - `daily_quest_summary` leaves optional quests out of `done_count`.
  - `profiles` gains `class`, `sworn_foes`, `home_grounds`, `hud_mode` and `text_scale`.
- `lib/character.ts` — pure rules, with tests in `lib/character.test.ts`:
  - **Seven attributes** (1–20), each read from the last 66 days: Vigor, Craft, Focus, Spirit, Presence, Bond and Devotion. A stat reaches 20 when its quests are done on about 70% of days, or 35% for Devotion. A habit younger than 14 days is judged on 14 days, so one tick can't max a stat.
  - **Mastery** M1–M7 per quest (1, 7, 21, 45, 66, 150, 365 completions). M5 and above earn +1 XP.
  - **Season rank** from XP earned in the current 66-day season: Ember, Kindled, Tempered, Forged, Gilded, Radiant.
  - **Sworn Foes** (+2 XP on quests tagged against them) and **Home Grounds** (+1 XP). Hearth comes first and Court opens at level 6. A second and third slot open at levels 6 and 10.
  - **Karma's mood** (asleep, alert, proud, zoomies, waiting) from the day's progress, the walk and the hour.
- **Four tabs:** Quests, Hero, Camp and Chronicle.
  - **Hero** holds the character card, attributes, Sworn Foe, Home Ground and Mastery. Goals, Reflection and Week Recap sit under Oaths, with display settings last.
  - **Camp** holds the Core Pillars.
  - **Chronicle** holds the charts and AI insight.
- **HUD** in three modes: Full, Minimal and Off.
  - **Full:** the level bar in a rank-coloured frame, plus a thin line pinned to the top after scrolling.
  - **Minimal:** the line only.
  - **Off:** nothing.
- **Text size** setting: 100%, 115% or 130%.
- **Karma card** on today's Quests tab, using the six poses in `public/karma/`.
- Quest cards show bonus XP and mark optional quests. Rank tier colours are `--color-tier-1..6` in `globals.css`. The UI respects `prefers-reduced-motion`.
- Server Actions: `saveSwornFoes`, `syncHomeGrounds`, `saveDisplaySettings` and `setHabitTags`. `setQuestCompletion` now stores the bonus in `xp_awarded`.

### Changed
- Optional quests don't count toward the day's quest total, the section counts or the streak.
- `computeGameState` also returns `seasonXp`.

---

## [0.3.0] — 2026-12-10

Game loop. Habits become daily quests that earn XP, with levels, streaks, streak freezes, a 66-day program and Hard Mode.

### Added
- **Migration `004_game_loop.sql`** — `habits`, `habit_completions` and `programs` tables with RLS, a `daily_quest_summary` view, and a backfill that copies every ticked habit in `daily_logs` into the new tables. Additive and safe to re-run.
- `lib/game.ts` — the rules, as pure functions of stored data: quest XP, level curve, streaks, freezes, program progress, Hard Mode. `RULES` at the top holds every number.
- `lib/game.test.ts` — 18 tests for the rules. Run with `npm test`.
- `lib/quests.ts` — built-in habit seeds and the mapping to legacy `daily_logs` columns.
- `components/game/` — `LevelBar` (level, XP, streak, freezes on every tab), `ProgramCard` (start, Day X / 66, end), `XpToast`, and the `useGame` hook that holds game state.
- `components/habits/quest-card.tsx`, `quest-section.tsx` — one card for built-in and custom habits; every habit can be edited or removed.
- Server Actions: `getGameData`, `setQuestCompletion`, `createHabit`, `updateHabit`, `archiveHabit`, `importLocalHabits`, `startProgram`, `abandonProgram`.

### Changed
- Custom habits are stored in Supabase. Habits saved in a browser's localStorage are imported once on first load.
- Built-in habits are written to both `habit_completions` and their `daily_logs` column, so the Insights tab is unchanged.
- Removing a habit archives it from today, keeping its history and XP.
- Garmin sync also completes the 10K Steps quest.
- Create Habit sheet sits above the tab bar (its save button was partly covered).
- If migration 004 has not been run, the dashboard still loads, habit ticks save the old way, and a notice explains how to turn the game on.

- **Offline quest ticks.** Every tick is stored in IndexedDB (`lib/offline-queue.ts`), then sent. A tick that fails for lack of a connection stays queued and is replayed in order when the browser is back online or the dashboard next loads. One entry per habit per day: the last write wins. A "Saved offline" line shows while ticks are waiting. Ticks the server refuses are dropped and reported as a save error. Tests in `lib/offline-queue.test.ts`.

### Removed
- `components/habits/habit-card.tsx`, `custom-habit-card.tsx` (replaced by `quest-card.tsx`).
- `@anthropic-ai/sdk` and its `serverExternalPackages` entry in `next.config.ts`: nothing imported it.

### Docs
- README, `docs/architecture.md`, `docs/project-status.md`, `.env.local.sample` and `CLAUDE.md` now match the code: AI runs on **Gemini** (`gemini-2.5-flash`, `GEMINI_API_KEY`), step sync is **Garmin** (`GARMIN_EMAIL` / `GARMIN_PASSWORD`). The 0.1.0 entries below record what shipped then; Claude was later replaced by Gemini and Google Fit by Garmin.

### Fixed
- "Today" is the user's local date, not the UTC date, so days roll over at local midnight. The dashboard stores the browser's time zone in a `tz` cookie, the server reads it, and `useLocalDay` refreshes the page at local midnight or when an open tab comes back on a new day. Date nav, heatmap, Insights ranges, Week Recap and the AI insight window use the local date too.
- Garmin step sync, evening reflections and other partial saves no longer reset `daily_score` to 0.
- Saving Core Pillar scores for a past day no longer writes them to today.
- Hydration error (React #418) for users outside the server's time zone, caused by the time-of-day greeting.
- All lint errors (refs during render, setState in effects, a component created during render).
- Signed-in users' time zone is saved on a new `profiles` row (migration `005_profiles.sql`, **not yet applied**). The server uses it first, then the `tz` cookie. Until 005 is run, the cookie alone keeps working.
- `upsertDailyLog` recomputes `daily_score` only when the write includes a Core Pillar score. Step syncs and reflections leave the stored score untouched and skip the extra read.
- Tests: `lib/habits.test.ts` (8) for local dates, Singapore 01:00, and when the score is recomputed; a game test for the local day boundary.

### Rules
| Rule | Value |
|---|---|
| Quest | 10 XP, +5 for each count above 1 |
| Perfect day (every quest) | +25 XP |
| Day counts toward streak | at least half the day's quests (Hard Mode: all) |
| Streak bonus | +2 XP × streak length, capped at 10 days |
| Streak milestones | 7 / 21 / 30 / 66 days → 50 / 150 / 250 / 500 XP |
| Streak freeze | earned every 7 streak days, hold up to 2, used automatically on a missed day |
| Level L | starts at 50·L·(L−1) XP |
| Hard Mode miss | −50 XP, streak and program back to day 1, no freezes |
| Program complete | up to 500 XP, scaled by days hit |

---

## [0.2.0] — 2026-05-06

### Added
- **Demo mode** — "Try demo without an account" link on sign-in page sets a `demo_mode` cookie, bypasses Supabase auth, and runs the full UI in-memory with no data persistence
- `/api/demo/start` and `/api/demo/stop` routes to set/clear the demo cookie
- Demo banner on dashboard with "Exit demo" link

### Changed
- `proxy.ts` middleware now allows requests through if `demo_mode=1` cookie is present
- `DashboardShell` accepts optional `isDemo` prop and renders demo banner
- `IntegrateTab` skips debounced server saves when `isDemo` is true
- `VisualizeTab` skips data fetching when `isDemo` is true

---

## [0.1.0] — 2026-05-06

### Added

#### Core Infrastructure
- `types/habit.ts` — TypeScript interfaces for `DailyLog`, `WeeklyLog`, `AiInsight`, `HabitDefinition`, `CorePillarDefinition`
- `lib/habits.ts` — All habit/pillar constants, `calculateDailyScore()`, date helpers (`todayISO`, `weekStartISO`, `isFriday`)
- `app/dashboard/actions.ts` — Server Actions: `upsertDailyLog`, `getDailyLog`, `upsertWeeklyLog`, `getWeeklyLog`, `getLast30Days`, `getDateRange`, `getAllLogs`, `deleteAiInsightCache`

#### Integrate Tab
- **Core Pillars** — 5 range sliders (1–5) with distinct accent colors (amber, emerald, violet, sky, rose), free text note, "Save Core Pillars" button with saved-at timestamp
- **Morning Habit Stack** — ☕ Pourover Coffee, 🐕 Dog Walk, 🥗 Healthy Lunch — Yes/No toggles with completion counter
- **Evening Habit Stack** — 🏋️ Gym, 🍳 Cook a Meal (+ meal count 1–3), 🧘 Meditation, 👟 10K Steps (+ step count text), 🥦 Healthy Dinner, 💻 Focus Work, 📚 30min Reading — Yes/No toggles
- **Daily Score Banner** — Live score progress bar with color shift (gray → amber → green)
- **Evening Reflection** — Free text textarea, debounce-saved
- **End of Week Recap** — Collapsible section (auto-opens on Fridays); 4 Yes/No questions + free text
- 800ms debounced auto-save for all habit/pillar changes

#### Visualize Tab
- **AI Insight Card** — Calls Claude API (`claude-sonnet-4-6`; later replaced by Gemini), cached per day; shows correlation text, predicted pillar bar chart, weekly narrative; "Regenerate" button
- **Streak Section** — Per-habit current streak and all-time best
- **Core Pillar Line Chart** — Recharts `LineChart` with 5 colored lines, time-range filter (7D / 30D / 90D / 1Y)
- **Activity Heatmap** — 12-week CSS grid with intensity shading based on daily score
- **Data Table** — Sortable by date/score, date range filter, inline cell editing for pillar scores

#### API Routes (Google Fit routes later removed in favour of Garmin)
- `POST /api/ai-insight` — Generates/caches Claude insight with 30-day habit context
- `GET /api/google-fit/auth` — Initiates Google OAuth for fitness data
- `GET /api/google-fit/callback` — Handles OAuth callback, stores tokens
- `GET /api/google-fit/steps?date=` — Returns step count for a given date

#### Database (Supabase)
- `daily_logs` table with RLS
- `weekly_logs` table with RLS
- `ai_insights` cache table with RLS
- `google_fit_tokens` table with RLS

#### Infrastructure
- Installed `recharts`, `@anthropic-ai/sdk`, `server-only`
- `next.config.ts` updated with `serverExternalPackages: ['@anthropic-ai/sdk']`
- `lib/ai.ts` — Anthropic SDK wrapper, prompt builder, JSON response parser
- `lib/google-fit.ts` — Token management + Google Fit REST API calls

---

## [0.0.1] — 2026-03-13 (Boilerplate)

Initial Next.js 16 starter template with:
- Supabase Auth (sign-in / sign-up / sign-out)
- Protected `/dashboard` route
- `Button`, `Card`, `Input` UI components
- `Header`, `Footer`, `Container` layout components
- `proxy.ts` auth middleware
- Vercel-ready deployment setup
