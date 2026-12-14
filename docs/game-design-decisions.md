# Motivation Game — Decisions

Decisions taken on the next-stage PRD ("Motivation Game" scope), recorded 2026-12-12. Where this file and the PRD disagree, this file wins.

## Structure

| Topic | Decision |
|---|---|
| Navigation | Four tabs: **Quests**, **Hero**, **Camp**, **Chronicle**. |
| Home Ground | Starts as the **Hearth**; the **Court** unlocks at level 6. |
| Basketball | No basketball quest. |
| Migrations | 005 is `profiles` (time zone), so the PRD's migrations 005–008 become **006–009**. |
| Start of Phase 1 | After PR #5 is merged to `main` and deployed. |

## Rules

| Topic | Decision |
|---|---|
| Devotion | A 7th attribute, **Devotion** (1–20). It is fed by an optional game-day quest, "Watched/followed the Warriors". That quest is **not** counted in the streak bar. |
| Hard Mode v2 | **Replaces** the current flat Hard Mode penalty. |
| Last Stand | **6 lives**. |
| AI | Keep **Gemini** (`lib/ai.ts`, `GEMINI_API_KEY`). |
| Reminders | **Two push reminders a day**. |

## Karma (companion art)

- Drawn from photos of the real Karma, a black-and-tan Shiba Inu: tan eyebrow dots and cheeks, white muzzle, bib and paws, a curled tail with a cream underside, and a light-blue harness with a round tag. She is an original character, not a third-party one.
- Style: gold linework (`#C8A96E`) with flat black and cream fills on near-black (`#0C0C0C`).
- Made with Higgsfield (model `nano_banana_2_1`, three reference photos). Six poses cost 9 credits.
- Files are 512×512 WebP in `public/karma/`, named after the PRD moods:

| File | Mood | Shown when |
|---|---|---|
| `asleep.webp` | Asleep | Nothing done yet today |
| `alert.webp` | Alert | Day in progress |
| `proud.webp` | Proud | The day counts |
| `zoomies.webp` | Zoomies | Perfect day |
| `waiting.webp` | Waiting by the door | Walk Karma not done by late afternoon |
| `sunglasses.webp` | Sunglasses (egg) | 7 days in a row of Hit 10K Steps |

Any further art (more poses, animation, transparent cut-outs) needs sign-off before it is generated.

## Phase 2 (Companion)

| Topic | Decision |
|---|---|
| Migration number | The PRD's 006 (`unlocks`, `daily_state`) is **007**. |
| Karma art | Uses the six generated poses. Petting is a CSS motion on the current pose, so no new art was needed. |
| Heart acts | A reflection (1), a weekly recap note (2), rating all five pillars on a bad day, sum ≤ 12 (2), and an un-ticked quest (1). Rests and soundscapes join when they exist. Bands start at 3, 10, 25 and 50 points. |
| Gifts | Until rests exist (Phase 3), "yesterday counted" stands in for the evening rest. Trinkets only; Spark and soundscape gifts come with Phases 3 and 5. |
| Guard | Freezes were already used automatically, so Guard marks the moment rather than changing the rule. |

## Phase 3a (Program modes)

| Topic | Decision |
|---|---|
| Migration number | The PRD's 007 (`programs.mode`, `programs.lives`) is **008**. `hard_mode` is kept and written alongside `mode`. |
| Drop window | `recoverDays` is 1: only the day after the miss can win the drop back. The Long Memory perk (Phase 3b) will raise it to 2. |
| A second miss | Missing the recovery day loses the first drop for good and drops another 50 XP, which the next day can recover. |
| Small XP | The drop is never more than the XP you have, so XP never goes below zero. |
| Last Stand streak | A missed day still resets the streak; only XP is safe. |
| A fallen run | It stays on the card as "fell on day N" until you start a new run. From the day after the fall, normal rules apply. |

## Phase 3b (Trail roll, Sparks, perks)

| Topic | Decision |
|---|---|
| Migration number | The PRD's columns for the roll and perks are in **009**. `roll`, `rerolls` and `sparks_spent` already existed (007). |
| When the die is rolled | On a tap of Roll, not on first open, so the roll is a moment. The roll stays fixed for the day once made. |
| "Rested" | Until rests exist, "Rested" means yesterday counted (met the bar). |
| Modifier | Fixed when the day is first rolled (`roll_mod`), so a re-roll changes only the die. |
| Which quest pays | One required quest of the day, picked from the roll, so a re-roll can move the bonus. |
| Late roll | Rolling after ticking quests still pays: done quests are re-scored. |
| Several drops | With Long Memory, a second miss inside the window adds a drop; hitting the bar wins back every open drop. |
| Perks not yet live | Second Wind, Pathfinder and Keen Nose change systems that don't exist yet; they show as "Soon" and can't be learned. |
| Unlearning | Learning only adds; removing perks needs the season's respec. |

## Phase 3c (Trials, deeds, summaries)

| Topic | Decision |
|---|---|
| Storage | No migration. Trophies are `unlocks` rows (`trophy:<week start>`) with the trial, claim day and XP in `meta`. Tiered deeds are derived from history, so they can't drift. |
| Claiming | A Trophy is claimed with a tap (a moment), and only once the server agrees the trial is done. Its +30 counts as season XP on the claim day. |
| Picking a trial | Seeded by the week's Monday from the trials you can play (the quests they need exist), so it is the same on every device. Weekly-recap flags (social events) are not trials yet. |
| Deed tiers | Three tiers, I/II/III, coloured bronze, silver, gold from the rank palette. Unbroken uses days in a row that counted, not the freeze-protected streak. |
| End-of-day summary | Shown once the day counts, dismissed per day on the device. The "after the evening rest" showing waits for rests (Phase 5). |
| Season recap | Covers the 66-day season just ended. "Attributes gained" is shown as quests that fed each attribute, since attribute scores are a rolling window and not stored per season. |

## Visual overhaul (0.9.0)

| Topic | Decision |
|---|---|
| Logo | Derek picked Karma's head from six Higgsfield concepts (mountain trail, Karma's head, flame hexagon, "M" peaks, Karma on the summit, rings). The refined version with bold cream cheeks reads at 16–48px. |
| Direction | "Ranger's field journal": keep near-black and gold; add serif type, paper grain and hairline-gold panels. No gradients on surfaces. |
| Icon tile | Warm ink `#1A1611` so the dog's dark coat stands off the tile; the "any" icon has a faint gold inner border, the maskable one keeps the head inside the safe zone. |

## Life RPG (0.10.0)

| Topic | Decision |
|---|---|
| Traits | Derek asked for the traditional set from his reference: Wisdom, Confidence, Strength, Discipline, Focus. Domains map Stillness→Wisdom, Company and Devotion→Confidence, Court and Trail→Strength, Hearth→Discipline, Desk→Focus; reading also feeds Wisdom. |
| Bond and Devotion | Not shown as traits any more. Bond (Walk Karma) is kept behind the scenes for gift luck; the Warriors quest feeds Confidence at its own 2–3-a-week pace. |
| Numbers | A lifetime rating (10 a point) so the numbers grow like the reference, with a 7-day ▲ gain; the 66-day 1–20 score stays as "form". Nothing new is stored. |
| Style | Taken from the reference's patterns (wide heavy type, one hot accent, boxed tabs, wide quest cards, rating rows), not its branding or art. Quest and scene art is our own, painted with Higgsfield in one style (moody anime, ember light, dark left third for text); the reference's art is not used. |
| Accent | Ember `#FF6B1A` replaces gold for XP, level and rank. Domain, pillar and trait colours stay. |
| Progress | Derek prefers progress bars to rings: every ring, and the pillar wheel, is a bar. |
| Abilities (0.13.0) | Derek asked for the standard D&D stats, 8 to 20 (max). The five traits became STR, DEX, CON, INT, WIS, CHA in that order. Court (gym)→STR; Trail (walks, steps)→DEX; Hearth and water→CON; Desk→INT; Stillness and reflections→WIS (reading feeds INT and WIS); Company and Devotion→CHA. Gym weeks feed STR, cardio weeks DEX, social and hosted weeks CHA. |
| Ability numbers | The score is the old 66-day form on a D&D scale: 8 + 12 × points / target, so a fresh hero is all 8s and steady work (~70% of days) reaches 20. The modifier is floor((score − 10) / 2). The lifetime rating is no longer shown; it is kept only so the XP card can name the ability a quest fed. Bond keeps its 1–20 scale, which Karma's tricks are set against. Nothing new is stored. |
| Domain names (0.13.2) | Derek found Hearth and Court confusing. Domains show plain names: Kitchen, Gym, Outdoors, Work, Mind, Social, Fandom. The stored keys are unchanged. |
| Motion (0.11.0) | From the reference recording: a character banner with a big level numeral at the top of Quests, a level-up pop, and an XP card that drops from the top and counts up. Our own Ranger art, not the reference's character. |
