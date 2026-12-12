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
