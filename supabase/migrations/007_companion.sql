-- ============================================================
-- Migration 007: companion (Phase 2)
-- Run this in Supabase Dashboard → SQL Editor → New query → Run
--
--   profiles.companion_name — Karma's name, editable in the Hero tab
--   unlocks                 — things found or earned once: trinkets now;
--                             deeds, eggs, soundscapes, trophies later
--   daily_state             — random or one-off results of a local day,
--                             stored once and never re-derived: Karma's
--                             gift now; the d20 roll and rests in Phase 3
-- Heart is derived from countable acts and is not stored.
-- Additive and safe to run more than once. The app works before it is
-- run: the companion falls back to defaults and gifts are off.
-- ============================================================

-- ── profiles ────────────────────────────────────────────────
alter table public.profiles
  add column if not exists companion_name text not null default 'Karma';

alter table public.profiles drop constraint if exists profiles_companion_name_check;
alter table public.profiles add constraint profiles_companion_name_check
  check (char_length(companion_name) between 1 and 20);

-- ── unlocks ─────────────────────────────────────────────────
create table if not exists public.unlocks (
  user_id     uuid not null references auth.users(id) on delete cascade,
  key         text not null check (char_length(key) between 1 and 64),
  kind        text not null check (kind in ('deed', 'egg', 'trinket', 'soundscape', 'trophy')),
  unlocked_at timestamptz not null default now(),
  meta        jsonb,
  primary key (user_id, key)
);

alter table public.unlocks enable row level security;

drop policy if exists "Users can manage own unlocks" on public.unlocks;
create policy "Users can manage own unlocks"
  on public.unlocks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ── daily_state ─────────────────────────────────────────────
create table if not exists public.daily_state (
  user_id      uuid not null references auth.users(id) on delete cascade,
  log_date     date not null,
  roll         smallint check (roll between 1 and 20),
  rerolls      smallint not null default 0,
  short_rests  smallint not null default 0,
  long_rest_at timestamptz,
  gift_key     text,                 -- null: not rolled yet; 'none': rolled, nothing found
  sparks_spent smallint not null default 0,
  created_at   timestamptz not null default now(),
  primary key (user_id, log_date)
);

alter table public.daily_state enable row level security;

drop policy if exists "Users can manage own daily state" on public.daily_state;
create policy "Users can manage own daily state"
  on public.daily_state for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
